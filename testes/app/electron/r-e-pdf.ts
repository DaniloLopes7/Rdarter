import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Bloco, Projeto } from '../../../nucleo/tipos';
import { PAGINA_PADRAO } from '../../../nucleo/blocos';
import type { EventoDoPdf } from '../../../nucleo/contrato';
import { abrirApp, ate, fecharComoPessoa, novaBase, pedidos, semElectron, valor, type Aberto } from './apoio';

const semR = spawnSync('Rscript', ['--version']).status !== 0 || spawnSync('pandoc', ['--version']).status !== 0;
if (semR) console.warn('\n*** Testes do Electron com R PULADOS: faltam o R ou o Pandoc ***\n');
const fazer = (titulo: string, ...blocos: Bloco[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo, pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos }] });
const codigo = (id: string, r: string): Bloco => ({ tipo: 'codigo', id, r });
const RELATORIO = fazer('Relatório', { tipo: 'texto', id: 't1', html: '<p>Olá, mundo</p>' }, codigo('b1', 'x <- 1:4\nmean(x)'), codigo('b2', 'barplot(x)'));

describe.skipIf(semElectron || semR)('R e PDF no app de verdade', { timeout: 90_000 }, () => {
  let a: Aberto, b: Awaited<ReturnType<typeof novaBase>>, numero = 100;
  beforeAll(async () => { b = await novaBase(); a = await abrirApp(b.base); }, 60_000);
  afterAll(async () => { await a?.fechar(); await b?.apagar(); });
  beforeEach(() => a.janela.evaluate(() => { window.eventosDoPdf.length = 0; window.eventosDoR.length = 0; }));

  const criar = (p: Projeto) => a.janela.evaluate(p => window.rdarter!.projeto.criar(p), p).then(valor);
  const testar = async (pasta: string, projeto: Projeto, desde?: string) => {
    const pedido = ++numero, r = await a.janela.evaluate(p => window.rdarter!.r.testar(p), { pedido, pasta, projeto, ...(desde && { desde }) });
    if (!r.ok) return r;
    await ate(() => a.janela.evaluate(n => window.eventosDoR.some(e => e.tipo === 'fim' && e.pedido === n), pedido), 40_000);
    return a.janela.evaluate(n => window.eventosDoR.filter(e => e.pedido === n), pedido);
  };
  const gerar = async (pasta: string, projeto: Projeto, cancelarNa?: number) => {
    const pedido = ++numero;
    await a.janela.evaluate(([n, pasta, projeto, etapa]) => {
      const parar = window.rdarter!.pdf.aoAvancar(e => { if (e.tipo === 'etapa' && e.etapa === etapa) { parar(); void window.rdarter!.pdf.cancelar(); } });
      return window.rdarter!.pdf.gerar(n, pasta, projeto);
    }, [pedido, pasta, projeto, cancelarNa] as const);
    await ate(() => a.janela.evaluate(n => window.eventosDoPdf.some(e => e.pedido === n && e.tipo !== 'etapa'), pedido), 60_000);
    return a.janela.evaluate(n => window.eventosDoPdf.filter(e => e.pedido === n), pedido);
  };
  const processosDoR = () => a.app.evaluate(() => {
    const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
    const pai = new Map<number, number>(), nome = new Map<number, string>();
    for (const p of readdirSync('/proc').filter(n => /^\d+$/.test(n))) try {
      const t = readFileSync('/proc/' + p + '/stat', 'utf8'), f = t.lastIndexOf(')');
      pai.set(+p, +t.slice(f + 2).split(' ')[1]!); nome.set(+p, readFileSync('/proc/' + p + '/cmdline', 'utf8'));
    } catch { /* o processo terminou durante a leitura */ }
    const meu = (p: number): boolean => p === process.pid || (pai.has(p) && p > 1 && meu(pai.get(p)!));
    return [...nome].filter(([p, c]) => /servidor\.R|exec\/R/.test(c) && meu(p)).length;
  });

  it('a sessão do R só abre no primeiro teste, e o resultado volta ao reabrir', async () => {
    expect(await processosDoR()).toBe(0);
    const { pasta } = await criar(RELATORIO), eventos = await testar(pasta, RELATORIO);
    expect(eventos).toMatchObject([
      { tipo: 'bloco', id: 'b1', resultado: { status: 'ok', saida: ['[1] 2.5'] } }, { tipo: 'bloco', id: 'b2', resultado: { status: 'ok' } }, { tipo: 'fim', cancelado: false },
    ]);
    expect(await processosDoR()).toBeGreaterThan(0);
    const aberto = valor(await a.janela.evaluate(p => window.rdarter!.projeto.abrir(p), pasta));
    if (aberto.situacao !== 'aberto') throw Error('fechado');
    const [grafico] = aberto.aberto.resultados.b2!.graficos;
    expect(await a.janela.evaluate(src => new Promise<number>(f => { const i = new Image(); i.onload = () => f(i.naturalWidth); i.onerror = () => f(0); i.src = src; }), grafico!)).toBeGreaterThan(500);
    const lista = valor(await a.janela.evaluate(() => window.rdarter!.projeto.listar()));
    expect(lista.find(p => p.pasta === pasta)).toMatchObject({ testado: true, erros: 0, blocosR: 2 });
    // Código mudado depois do teste: o resultado antigo não volta como se fosse dele.
    const mudado = fazer('Relatório', codigo('b1', 'x <- 9\nmean(x)'), codigo('b2', 'barplot(x)'));
    valor(await a.janela.evaluate(([p, d, m]) => window.rdarter!.projeto.salvar(p, d, m), [pasta, mudado, aberto.aberto.marca] as const));
    expect(valor(await a.janela.evaluate(p => window.rdarter!.projeto.abrir(p), pasta))).toMatchObject({ aberto: { resultados: {} } });
  });
  it('a Prévia sai dos últimos resultados, sem rodar o R', async () => {
    const { pasta } = await criar(fazer('Prévia', ...RELATORIO.secoes[0]!.blocos, { tipo: 'imagem', id: 'im', arquivo: 'imagens/sumiu.png' }));
    const inicio = Date.now();
    const bytes = valor(await a.janela.evaluate(async ([pasta, projeto]) => {
      const r = await window.rdarter!.pdf.previa(1, pasta, projeto, { b1: { status: 'ok', saida: ['saída guardada'], avisos: [], erros: [], graficos: [] } });
      return r.ok ? { ok: true as const, valor: [...r.valor] } : r;
    }, [pasta, fazer('Prévia', ...RELATORIO.secoes[0]!.blocos, { tipo: 'imagem', id: 'im', arquivo: 'imagens/sumiu.png' })] as const));
    console.log('prévia em', Date.now() - inicio, 'ms');
    const arquivo = join(b.base, 'previa.pdf');
    await writeFile(arquivo, new Uint8Array(bytes));
    const texto = spawnSync('pdftotext', ['-layout', arquivo, '-'], { encoding: 'utf8' }).stdout;
    expect(texto).toContain('saída guardada');
    expect(texto).toContain('Olá, mundo');
    expect(texto).toContain('Página 1 de 1');
  });
  it('gera o PDF nas quatro etapas; abrir e mostrar na pasta', async () => {
    const { pasta } = await criar(fazer('Vendas: 2026/1', ...RELATORIO.secoes[0]!.blocos)), projeto = fazer('Vendas: 2026/1', ...RELATORIO.secoes[0]!.blocos);
    const inicio = Date.now(), eventos = await gerar(pasta, projeto), fim = eventos.at(-1) as Extract<EventoDoPdf, { tipo: 'pronto' }>;
    console.log('PDF em', Date.now() - inicio, 'ms');
    expect(eventos.slice(0, -1)).toMatchObject([1, 2, 3, 4].map(etapa => ({ tipo: 'etapa', etapa })));
    expect(fim).toMatchObject({ tipo: 'pronto', nome: 'Vendas 20261.pdf', paginas: 1, arquivo: join(b.projetos, 'Vendas 20261.pdf') });
    const texto = spawnSync('pdftotext', ['-layout', fim.arquivo, '-'], { encoding: 'utf8' }).stdout;
    expect(texto).toMatch(/Olá, mundo[\s\S]*\[1\] 2\.5[\s\S]*Página 1 de 1/);
    expect(spawnSync('pdfimages', ['-list', fim.arquivo], { encoding: 'utf8' }).stdout.split('\n').length).toBeGreaterThan(3);
    if (process.env.RDARTER_GUARDAR) spawnSync('pdftoppm', ['-r', '60', '-png', fim.arquivo, process.env.RDARTER_GUARDAR]);
    expect(await a.janela.evaluate(f => window.rdarter!.pdf.abrir(f), fim.arquivo)).toEqual({ ok: true, valor: null });
    expect(await a.janela.evaluate(f => window.rdarter!.pdf.mostrarNaPasta(f), fim.arquivo)).toEqual({ ok: true, valor: null });
    expect(await a.janela.evaluate(f => window.rdarter!.pdf.abrir(f), join(pasta, 'projeto.json'))).toMatchObject({ ok: false });
    expect((await pedidos(a.app)).slice(-2)).toEqual([['abrir', fim.arquivo], ['mostrar', fim.arquivo]]);

    // Outro projeto com o mesmo título não toma o PDF do primeiro; o primeiro continua com o seu nome.
    const outro = await criar(projeto);
    expect((await gerar(outro.pasta, projeto)).at(-1)).toMatchObject({ nome: 'Vendas 20261 2.pdf' });
    expect((await gerar(pasta, projeto)).at(-1)).toMatchObject({ nome: 'Vendas 20261.pdf' });
  });
  it.runIf(process.platform === 'linux')('o app morto no meio do PDF não deixa o R rodando', async () => {
    const base = await novaBase(), outro = await abrirApp(base.base);
    try {
      const p = fazer('Sem fim', codigo('b1', 'writeLines(as.character(Sys.getpid()), "pid")\nrepeat {}'));
      p.secoes[0]!.blocos = p.secoes[0]!.blocos.map(b => ({ ...b, tempoLimite: 60 }));
      const { pasta } = valor(await outro.janela.evaluate(p => window.rdarter!.projeto.criar(p), p));
      await outro.janela.evaluate(([pasta, p]) => { void window.rdarter!.pdf.gerar(1, pasta, p); }, [pasta, p] as const);
      const pid = () => readFile(join(pasta, 'pid'), 'utf8').then(Number, () => 0);
      await ate(pid);
      const r = await pid(), vivo = () => { try { process.kill(r, 0); return true; } catch { return false; } };
      expect(vivo()).toBe(true);
      // O Electron de verdade, e não um intermediário do npm.
      process.kill(await outro.app.evaluate(() => process.pid), 'SIGKILL');
      await ate(() => !vivo(), 3000);
    } finally { await outro.fechar(); await base.apagar(); }
  });
  it.each([1, 2, 3, 4])('cancelar na etapa %i mantém o PDF anterior e não deixa sobras', async etapa => {
    const p = fazer('Cancelar', codigo('b1', 'Sys.sleep(0.3)')), { pasta } = await criar(p), nome = (await gerar(pasta, p)).at(-1) as Extract<EventoDoPdf, { tipo: 'pronto' }>;
    const antes = await stat(nome.arquivo);
    const eventos = await gerar(pasta, p, etapa);
    expect(eventos.at(-1)).toMatchObject({ tipo: 'cancelado' });
    expect(eventos.filter(e => e.tipo === 'etapa')).toHaveLength(etapa);
    expect((await stat(nome.arquivo)).mtimeMs).toBe(antes.mtimeMs);
    await ate(async () => (await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)) === 1);
    expect((await readdir(join(pasta, '.rdarter'))).filter(n => /^pdf-|\.tmp$/.test(n))).toEqual([]);
    expect((await readdir(b.projetos)).filter(n => n.endsWith('.tmp'))).toEqual([]);
  });
  it('erro no R para o PDF e leva ao bloco; imagem que falta para antes do R', async () => {
    const p = fazer('Com erro', codigo('b1', 'x <- 1'), codigo('b2', 'nada + 1'));
    await criar(p);
    await a.janela.reload();
    await a.janela.waitForSelector('#raiz *');
    await a.janela.getByRole('button', { name: 'Continuar' }).click();
    await a.janela.getByRole('button', { name: 'Gerar PDF' }).first().click();
    await a.janela.getByText('O PDF não foi gerado').waitFor({ timeout: 40_000 });
    await a.janela.getByText(/nada.*não encontrado/).first().waitFor();
    await a.janela.getByRole('button', { name: 'Corrigir o bloco' }).click();
    await a.janela.locator('#bloco-b2').waitFor();
    await a.janela.evaluate(() => { window.eventosDoPdf = []; window.eventosDoR = []; window.rdarter!.pdf.aoAvancar(e => window.eventosDoPdf.push(e)); window.rdarter!.r.aoReceberResultado(e => window.eventosDoR.push(e)); });
    const q = fazer('Sem imagem', { tipo: 'imagem', id: 'im', arquivo: 'imagens/sumiu.png' }), { pasta } = await criar(q);
    expect(await gerar(pasta, q)).toMatchObject([{ etapa: 1 }, { tipo: 'erro', etapa: 1, bloco: 'im', mensagem: expect.stringContaining('imagens/sumiu.png') }]);
  });

  it('projeto desconhecido não roda R antes da confirmação, por nenhum canal', async () => {
    const pasta = join(b.base, 'baixado'), prova = join(b.base, 'rodou');
    await mkdir(pasta);
    const p = fazer('De alguém', codigo('b1', `file.create(${JSON.stringify(prova)})`));
    await writeFile(join(pasta, 'projeto.json'), JSON.stringify(p));
    const rodou = () => stat(prova).then(() => true, () => false);
    const tentar = async () => {
      expect(await testar(pasta, p)).toMatchObject({ ok: false });
      expect((await gerar(pasta, p)).at(-1)).toMatchObject({ tipo: 'erro', etapa: 1 });
      expect(await a.janela.evaluate(x => window.rdarter!.projeto.duplicar(x), pasta)).toMatchObject({ ok: false, codigo: 'nao-confiavel' });
      expect(await rodou()).toBe(false);
    };
    await tentar();
    expect(valor(await a.janela.evaluate(x => window.rdarter!.projeto.abrir(x), pasta))).toMatchObject({ situacao: 'precisa-confirmar', blocosR: 1 });
    await tentar();
    const semRodar = valor(await a.janela.evaluate(x => window.rdarter!.projeto.abrirArquivo(x + '/projeto.json', 'sem-rodar'), pasta));
    expect(semRodar).toMatchObject({ situacao: 'aberto', aberto: { semRodar: true } });
    await tentar();
    expect(valor(await a.janela.evaluate(x => window.rdarter!.projeto.abrirArquivo(x + '/projeto.json', 'confiar'), pasta))).toMatchObject({ aberto: { semRodar: false } });
    expect(await testar(pasta, p)).toMatchObject([{ resultado: { status: 'ok' } }, { tipo: 'fim' }]);
    expect(await rodou()).toBe(true);
  });
  it('pela tela: abre sem rodar, e confia com o projeto já aberto', async () => {
    const pasta = join(b.base, 'baixado 2');
    await mkdir(pasta);
    await writeFile(join(pasta, 'projeto.json'), JSON.stringify(fazer('Outro de fora', codigo('b1', 'cat("rodei", 40 + 2)'))));
    await a.app.evaluate((_, f) => { (globalThis as unknown as { escolhas: string[][] }).escolhas.push([f]); }, join(pasta, 'projeto.json'));
    await a.janela.getByRole('button', { name: /Projetos/ }).first().click();
    await a.janela.getByRole('button', { name: 'Abrir arquivo' }).click();
    await a.janela.getByRole('button', { name: 'Abrir sem rodar' }).click();
    await a.janela.locator('#bloco-b1').waitFor();
    await a.janela.keyboard.press('Control+Enter');
    await a.janela.getByRole('alertdialog').getByRole('button', { name: 'Confiar e rodar' }).click();
    await a.janela.getByText('rodei 42').first().waitFor({ timeout: 30_000 });
  });
  it('fechar com um bloco rodando encerra o R', async () => {
    const p = fazer('Longo', { tipo: 'codigo', id: 'b1', r: 'Sys.sleep(20)', tempoLimite: 30 }), { pasta } = await criar(p);
    void a.janela.evaluate(x => window.rdarter!.r.testar(x), { pedido: ++numero, pasta, projeto: p }).catch(() => {});
    await ate(async () => (await processosDoR()) > 0);
    const pid = a.app.process().pid!;
    await fecharComoPessoa(a);
    const sobras = spawnSync('pgrep', ['-af', b.base], { encoding: 'utf8' }).stdout.split('\n').filter(l => l && !l.includes('pgrep'));
    expect(sobras, String(pid)).toEqual([]);
    expect(spawnSync('pgrep', ['-f', 'servidor.R'], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean).filter(q => spawnSync('readlink', ['/proc/' + q + '/cwd'], { encoding: 'utf8' }).stdout.includes(b.base))).toEqual([]);
  });
});
