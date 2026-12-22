import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { link, mkdir, readdir, readFile, rename, symlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { _electron } from '@playwright/test';
import { PNG } from 'pngjs';
import { enderecoDeArquivo } from '../../../nucleo/contrato';
import { PAGINA_PADRAO } from '../../../nucleo/blocos';
import type { Bloco, Projeto } from '../../../nucleo/tipos';
import { abrirApp, ate, escolher, novaBase, pedidos, semElectron, valor, type Aberto } from './apoio';

const png = PNG.sync.write(new PNG({ width: 4, height: 3, fill: true }));
const fazer = (titulo: string, ...blocos: Bloco[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo, pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos }] });

describe.skipIf(semElectron)('segurança da janela', { timeout: 60_000 }, () => {
  let a: Aberto, b: Awaited<ReturnType<typeof novaBase>>, servidor: Server, porta = 0;
  const recebidos: string[] = [];
  beforeAll(async () => {
    servidor = createServer((q, r) => { recebidos.push(q.url!); r.setHeader('access-control-allow-origin', '*'); r.end('oi'); }).listen(0, '127.0.0.1');
    await new Promise(f => servidor.once('listening', f));
    porta = (servidor.address() as AddressInfo).port;
    b = await novaBase(); a = await abrirApp(b.base);
  }, 60_000);
  afterAll(async () => { await a?.fechar(); await b?.apagar(); servidor.close(); });

  it('a página não alcança o Node nem o Electron', async () => {
    expect(await a.janela.evaluate(() => ['require', 'process', 'module', 'Buffer', 'global', 'ipcRenderer', 'electron'].filter(n => n in window))).toEqual([]);
    expect(await a.janela.evaluate(() => Object.keys(window.rdarter!).sort())).toEqual(['ambiente', 'aoFechar', 'configuracoes', 'elemento', 'pdf', 'projeto', 'r']);
    const p = await a.app.evaluate(({ webContents }) => { const w = webContents.getAllWebContents()[0]!; return (w as unknown as { getLastWebPreferences(): Record<string, unknown> }).getLastWebPreferences(); });
    expect(p).toMatchObject({ contextIsolation: true, nodeIntegration: false, sandbox: true });
    expect(a.app.process().spawnargs.join(' ')).not.toContain('no-sandbox');
    // O processo da página roda preso pelo seccomp do sistema.
    if (process.platform === 'linux') {
      const pid = await a.app.evaluate(({ webContents }) => webContents.getAllWebContents()[0]!.getOSProcessId());
      expect(await readFile(`/proc/${pid}/status`, 'utf8')).toMatch(/^Seccomp:\s2$/m);
    }
  });
  it('script embutido, eval, arquivos do disco e internet são barrados', async () => {
    const r = await a.janela.evaluate(async porta => {
      const w = window as unknown as { invadiu?: number };
      const s = document.createElement('script'); s.textContent = 'window.invadiu = 1'; document.body.append(s);
      const i = document.createElement('div'); i.innerHTML = '<img src="x:" onerror="window.invadiu = 2">'; document.body.append(i);
      const buscar = (u: string) => fetch(u).then(() => 'passou', () => 'barrado');
      const imagem = (u: string) => new Promise<string>(f => { const m = new Image(); m.onload = () => f('passou'); m.onerror = () => f('barrado'); m.src = u; });
      const saida = [await buscar(`http://127.0.0.1:${porta}/f`), await buscar('file:///etc/passwd'), await imagem(`http://127.0.0.1:${porta}/i.png`), await buscar('rdarter://editor/../app/main.cjs'), await buscar('rdarter://editor/%2e%2e%2fapp/main.cjs').then(async x => x === 'passou' ? (await fetch('rdarter://editor/%2e%2e%2fapp/main.cjs')).status : x)];
      s.remove(); i.remove();
      return { invadiu: w.invadiu, saida };
    }, porta);
    expect(r.invadiu).toBeUndefined();
    expect(r.saida.slice(0, 3)).toEqual(['barrado', 'barrado', 'barrado']);
    expect(r.saida[4]).toBe(404);
    expect(recebidos).toEqual([]);
  });
  it('a sessão barra a internet mesmo sem a política de conteúdo', async () => {
    const abriu = await a.app.evaluate(async ({ BrowserWindow }, porta) => {
      const j = new BrowserWindow({ show: false });
      try { await j.loadURL(`http://127.0.0.1:${porta}/direto`); return true; } catch { return false; } finally { j.destroy(); }
    }, porta);
    expect(abriu).toBe(false);
    expect(recebidos).toEqual([]);
  });
  it('navegação, janela nova e permissões são negadas; link abre no navegador do sistema', async () => {
    const endereco = a.janela.url();
    await a.janela.evaluate(p => { location.href = `http://127.0.0.1:${p}/fora`; }, porta);
    await a.janela.evaluate(() => { location.href = 'file:///etc/passwd'; }).catch(() => {});
    expect(await a.janela.evaluate(p => window.open(`http://127.0.0.1:${p}/nova`) === null, porta)).toBe(true);
    await a.janela.waitForTimeout(300);
    expect(a.janela.url()).toBe(endereco);
    expect(await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
    expect((await pedidos(a.app)).filter(([q]) => q === 'navegador').map(([, u]) => u)).toEqual([`http://127.0.0.1:${porta}/fora`, `http://127.0.0.1:${porta}/nova`]);
    expect(recebidos).toEqual([]);
    expect(await a.janela.evaluate(async () => [
      await Notification.requestPermission(),
      await new Promise(f => navigator.geolocation.getCurrentPosition(() => f('passou'), () => f('negado'))),
      await navigator.mediaDevices.getUserMedia({ audio: true }).then(() => 'passou', () => 'negado'),
    ])).toEqual(['denied', 'negado', 'negado']);
  });
  it('pedido de outro quadro ou fora do formato é recusado', async () => {
    const respostas = await a.app.evaluate(async ({ ipcMain, webContents }) => {
      const tratador = (ipcMain as unknown as { _invokeHandlers: Map<string, (e: unknown, ...a: unknown[]) => Promise<unknown>> })._invokeHandlers.get('configuracoes:ler')!;
      const principal = webContents.getAllWebContents()[0]!.mainFrame;
      const tentar = (senderFrame: unknown) => Promise.resolve(tratador({ senderFrame, sender: principal, _throw() {}, _reply() {} })).then(() => 'passou', e => String(e));
      return [await tentar({ url: principal.url }), await tentar(null)];
    });
    expect(respostas).toEqual([expect.stringContaining('recusado'), expect.stringContaining('recusado')]);
    // Um quadro de verdade dentro da página não recebe a ponte.
    expect(await a.janela.evaluate(() => { const q = document.createElement('iframe'); document.body.append(q); const tem = 'rdarter' in q.contentWindow!; q.remove(); return tem; })).toBe(false);
    expect(await a.janela.evaluate(() => (window.rdarter!.projeto.abrir as (x: unknown) => Promise<unknown>)('relativo'))).toMatchObject({ ok: false });
    expect(await a.janela.evaluate(() => (window.rdarter!.projeto.criar as (x: unknown) => Promise<unknown>)({}))).toMatchObject({ ok: false });
  });
  it('o protocolo só entrega imagem de dentro do projeto', async () => {
    const { pasta } = valor(await a.janela.evaluate(p => window.rdarter!.projeto.criar(p), fazer('Imagens')));
    await mkdir(join(pasta, 'imagens'));
    await writeFile(join(pasta, 'imagens/boa.png'), png);
    await writeFile(join(pasta, 'imagens/texto.png'), 'segredo');
    await writeFile(join(b.base, 'fora.png'), png);
    await symlink(join(b.base, 'fora.png'), join(pasta, 'imagens/atalho.png'));
    await symlink(b.base, join(pasta, 'pasta'));
    await link(join(b.base, 'fora.png'), join(pasta, 'imagens/duro.png'));
    const abre = (u: string) => a.janela.evaluate(src => new Promise<boolean>(f => { const m = new Image(); m.onload = () => f(true); m.onerror = () => f(false); m.src = src; }), u);
    expect(await abre(enderecoDeArquivo(pasta, 'imagens/boa.png'))).toBe(true);
    for (const r of ['imagens/texto.png', 'imagens/atalho.png', 'imagens/duro.png', 'pasta/fora.png', 'projeto.json', '../../../fora.png'])
      expect(await abre(enderecoDeArquivo(pasta, r)), r).toBe(false);
    expect(await abre(enderecoDeArquivo(pasta, 'x').replace(/x$/, '..%2F..%2F..%2Ffora.png'))).toBe(false);
  });
  it('a Prévia não busca imagem na internet, mesmo dentro de elemento e de CSS', async () => {
    const url = `http://127.0.0.1:${porta}/rastro.png`, p = fazer('Rastro',
      { tipo: 'texto', id: 't', html: `<p>texto<img src="${url}" srcset="${url} 2x"></p>`, estilo: {} },
      { tipo: 'elemento', id: 'e', modelo: 'x', campos: {}, copia: { html: `<div class="a">elemento<img src="${url}"></div>`, css: `.a{background:url(${url})} @import "${url}";` } });
    const { pasta } = valor(await a.janela.evaluate(p => window.rdarter!.projeto.criar(p), p));
    expect(await a.janela.evaluate(([pasta, p]) => window.rdarter!.pdf.previa(1, pasta, p, {}).then(r => r.ok), [pasta, p] as const)).toBe(true);
    expect(recebidos).toEqual([]);
  });
  it('elemento e texto de um projeto recebido não cobrem o app nem o recarregam', async () => {
    const fixo = 'position: fixed; inset: 0; z-index: 2147483647; background: #f00';
    const hostil = fazer('Hostil', { tipo: 'elemento', id: 'e', modelo: 'x', campos: {}, copia: { html: '<a href="index.html">sair</a>', css: `:host { ${fixo.replaceAll(';', ' !important;')} } a { display: block; background: #f00 }` } },
      { tipo: 'texto', id: 't', html: `<p style="${fixo}">texto</p>` });
    const pasta = join(b.projetos, 'Hostil');
    await mkdir(pasta);
    await writeFile(join(pasta, 'projeto.json'), JSON.stringify(hostil));
    const vermelho = async () => { const { data } = PNG.sync.read(await a.janela.screenshot()); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i]! > 240 && data[i + 1]! < 60) n++; return n / (data.length / 4); };
    await a.janela.reload();
    const cartao = a.janela.locator('.rd-projeto', { hasText: 'Hostil' }).first();
    await cartao.waitFor();
    await a.janela.waitForTimeout(1000);
    expect(await vermelho()).toBeLessThan(0.1);
    await cartao.click();
    const link = a.janela.locator('.rd-bloco a').first();
    await link.waitFor();
    expect(await vermelho()).toBeLessThan(0.25);
    await a.janela.evaluate(() => { (window as { marca?: number }).marca = 1; });
    const marca = () => a.janela.evaluate(() => (window as { marca?: number }).marca);
    await link.click();
    await a.janela.waitForTimeout(500);
    expect(await marca()).toBe(1);
    // Sem passar pelo elemento, para provar também a barreira do processo principal.
    await a.janela.evaluate(() => { const l = document.body.appendChild(document.createElement('a')); l.href = 'index.html'; l.click(); l.remove(); });
    await a.janela.waitForTimeout(500);
    expect(await marca()).toBe(1);
    expect(await link.count()).toBe(1);
  });
  it('elemento que começa e termina com parágrafo fica à mesma distância dos vizinhos que no PDF', async () => {
    const pasta = join(b.projetos, 'Margem'), texto = (id: string): Bloco => ({ tipo: 'texto', id, html: '<p>x</p>' });
    await mkdir(pasta);
    await writeFile(join(pasta, 'projeto.json'), JSON.stringify(fazer('Margem', texto('a'), { tipo: 'elemento', id: 'e', modelo: 'x', campos: {}, copia: { html: '<p>um</p><p>dois</p>', css: '' } }, texto('d'))));
    await a.janela.reload();
    await a.janela.locator('.rd-projeto', { hasText: 'Margem' }).first().click();
    const p = a.janela.locator('.rd-bloco p');
    await expect.poll(() => p.count()).toBe(4);
    const c = await p.evaluateAll(l => l.map(n => n.getBoundingClientRect()).map(r => [r.top, r.bottom]).sort((x, y) => x[0]! - y[0]!));
    // As mesmas medidas de testes/app/isolamento.test.ts, que usa o HTML do PDF.
    expect([1, 2, 3].map(i => Math.round(c[i]![0]! - c[i - 1]![1]!))).toEqual([16, 17, 16]);
  });
  it('elemento com CSS inválido não é gravado, e o anterior continua', async () => {
    const lista = valor(await a.janela.evaluate(() => window.rdarter!.elemento.listar())), e = lista.find(x => x.tipo === 'html')!;
    if (e.tipo !== 'html') throw Error();
    expect(await a.janela.evaluate(e => window.rdarter!.elemento.salvar(e), { ...e, css: '.a { color: red' })).toMatchObject({ ok: false, mensagem: expect.stringContaining('chave') });
    expect(JSON.parse(await readFile(join(b.projetos, 'elementos', e.nome + '.json'), 'utf8')).css).toBe(e.css);
  });
});

describe.skipIf(semElectron)('situações do computador', { timeout: 60_000 }, () => {
  it('sem a pasta dos projetos, abre, avisa e deixa escolher outra', async () => {
    const b = await novaBase();
    try {
      let a = await abrirApp(b.base);
      const disco = join(b.base, 'pendrive'), outra = join(b.base, 'outra');
      await mkdir(disco); await mkdir(outra);
      await escolher(a.app, disco);
      valor(await a.janela.evaluate(() => window.rdarter!.configuracoes.escolherPasta('projetos')));
      await a.fechar();
      await rename(disco, disco + '-desligado');
      a = await abrirApp(b.base);
      await a.janela.getByText(/pasta dos projetos não está disponível/).first().waitFor();
      expect(await readdir(b.base)).not.toContain('pendrive');
      expect((await a.janela.evaluate(() => window.rdarter!.configuracoes.ler())).pastas.projetos).toBe(disco);
      await escolher(a.app, outra);
      valor(await a.janela.evaluate(() => window.rdarter!.configuracoes.escolherPasta('projetos')));
      expect(await a.janela.evaluate(() => window.rdarter!.projeto.listar())).toEqual({ ok: true, valor: [] });
      await a.fechar();
    } finally { await b.apagar(); }
  });
  it('sem R, monta e salva; Testar e Gerar PDF explicam o que falta', async () => {
    const b = await novaBase(), vazio = join(b.base, 'vazio');
    await mkdir(vazio);
    // Este computador tem R: o teste aponta para um que não responde.
    await writeFile(join(vazio, 'Rscript'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const a = await abrirApp(b.base, { RDARTER_R: join(vazio, 'Rscript') });
    try {
      await a.janela.getByText('Vamos preparar o R').waitFor();
      const p = fazer('Sem R', { tipo: 'codigo', id: 'b1', r: '1' }), { pasta } = valor(await a.janela.evaluate(p => window.rdarter!.projeto.criar(p), p));
      expect(await a.janela.evaluate(x => window.rdarter!.r.testar(x), { pedido: 1, pasta, projeto: p })).toMatchObject({ ok: false, mensagem: expect.stringContaining('R') });
      await a.janela.evaluate(([x, p]) => window.rdarter!.pdf.gerar(9, x, p), [pasta, p] as const);
      await ate(() => a.janela.evaluate(() => window.eventosDoPdf.some(e => e.tipo === 'erro' && /R/.test(e.mensagem))));
    } finally { await a.fechar(); await b.apagar(); }
  });
  it('janela travada: oferece esperar ou fechar', async () => {
    const b = await novaBase(), a = await abrirApp(b.base);
    try {
      const saiu = new Promise<void>(f => a.app.process().once('exit', () => f()));
      await a.app.evaluate(() => { (globalThis as unknown as { respostas: number[] }).respostas.push(1); });
      void a.janela.evaluate(() => { for (;;); }).catch(() => {});
      await new Promise(f => setTimeout(f, 200));
      await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close());
      await saiu;
    } finally { await a.fechar(); await b.apagar(); }
  });
  it('a segunda abertura mostra a primeira janela e termina', async () => {
    const b = await novaBase(), a = await abrirApp(b.base);
    try {
      await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.minimize());
      const electron = join(resolve('node_modules/electron/dist'), 'electron');
      const r = spawnSync(electron, ['.'], { env: { ...process.env, RDARTER_DADOS: join(b.base, 'dados'), RDARTER_DOCUMENTOS: join(b.base, 'documentos') }, timeout: 15_000 });
      expect(r.status).toBe(0);
      await ate(() => a.app.evaluate(({ BrowserWindow }) => !BrowserWindow.getAllWindows()[0]!.isMinimized()));
    } finally { await a.fechar(); await b.apagar(); }
  });
});

const semR = spawnSync('Rscript', ['--version']).status !== 0;
describe.skipIf(semElectron || semR)('linha de comando', { timeout: 60_000 }, () => {
  const rodar = (...args: string[]) => rodarEm(process.env, ...args);
  const rodarEm = (env: NodeJS.ProcessEnv, ...args: string[]) => new Promise<{ codigo: number | null; saida: string; erro: string }>(f => {
    const p = spawn('npx', ['rdarter', ...args], { env }); let saida = '', erro = '';
    p.stdout.on('data', d => { saida += d; }); p.stderr.on('data', d => { erro += d; });
    p.once('close', codigo => f({ codigo, saida, erro }));
  });
  it('testar e pdf devolvem o resultado e o código de saída', async () => {
    const b = await novaBase();
    try {
      const pasta = join(b.base, 'linha'), arquivo = join(pasta, 'projeto.json');
      await mkdir(pasta);
      await writeFile(arquivo, JSON.stringify(fazer('Linha', { tipo: 'codigo', id: 'b1', r: '6 * 7' })));
      const t = await rodar('testar', arquivo);
      expect(t.codigo, t.erro).toBe(0);
      expect(JSON.parse(t.saida)).toMatchObject({ id: 'b1', resultado: { status: 'ok', saida: ['[1] 42'] } });
      const p = await rodar('pdf', arquivo, join(b.base, 'saída.pdf'));
      expect(p.codigo, p.erro).toBe(0);
      expect(p.saida.trim()).toBe(join(b.base, 'saída.pdf'));
      expect(spawnSync('pdftotext', [join(b.base, 'saída.pdf'), '-'], { encoding: 'utf8' }).stdout).toContain('[1] 42');

      expect(p.erro).toBe('');
      if (process.platform === 'linux') {
        const { DISPLAY: _x, WAYLAND_DISPLAY: _w, ...semTela } = process.env;
        expect(await rodarEm(semTela, 'pdf', arquivo)).toMatchObject({ codigo: 0, erro: '', saida: join(pasta, 'Linha.pdf') + '\n' });
        // Uma tela que não existe faz o Chromium desistir antes de ligar.
        expect(await rodarEm({ ...semTela, DISPLAY: ':77' }, 'pdf', arquivo)).toMatchObject({ codigo: 1, saida: '', erro: expect.stringContaining('não conseguiu iniciar') });
      }

      await writeFile(arquivo, JSON.stringify(fazer('Linha', { tipo: 'codigo', id: 'b1', r: 'nada' })));
      expect((await rodar('testar', arquivo)).codigo).toBe(1);
      const ruim = await rodar('pdf', arquivo);
      expect(ruim.codigo).toBe(1);
      expect(ruim.erro).toMatch(/b1: .*nada/);
      expect((await rodar('pdf', join(b.base, 'nao-existe.json'))).codigo).toBe(1);
      expect((await rodar('voar')).codigo).toBe(1);
    } finally { await b.apagar(); }
  });
});

describe.skipIf(semElectron)('sem o isolamento do Chromium', { timeout: 40_000 }, () => {
  const electron = resolve('node_modules/electron/dist/electron');
  it.skipIf(process.platform !== 'linux')('a linha de comando se recusa a rodar', async () => {
    const r = spawnSync(electron, ['.', '--no-sandbox', '--rdarter-pdf', 'x.json'], { encoding: 'utf8', timeout: 20_000 });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('sem a proteção');
  });
  it.skipIf(process.platform !== 'linux')('o app explica e não abre a janela', async () => {
    const b = await novaBase();
    const app = await _electron.launch({ args: ['.'], chromiumSandbox: false, env: { ...process.env as Record<string, string>, RDARTER_DADOS: join(b.base, 'dados'), RDARTER_DOCUMENTOS: join(b.base, 'documentos') } });
    try {
      await new Promise(f => setTimeout(f, 2500));
      expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(0);
    } finally { app.process().kill('SIGKILL'); await b.apagar(); }
  });
});
