// Percursos inteiros no Electron, só pela tela. Canais, segurança e casos isolados estão em testes/app/electron/.
import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PNG } from 'pngjs';
import type { Bloco, Projeto } from '../../../nucleo/tipos';
import { abrirApp, escolher, fecharComoPessoa, novaBase, pedidos, semElectron, type Aberto } from '../../app/electron/apoio';
import { AppDeTeste } from '../apoio/base';

const falta = (programa: string) => spawnSync(programa, ['--version']).status !== 0;
function semIsolamento() {
  if (process.platform !== 'linux') return '';
  const restrito = '/proc/sys/kernel/apparmor_restrict_unprivileged_userns';
  if (!existsSync(restrito) || readFileSync(restrito, 'utf8').trim() !== '1') return '';
  const caminho = resolve('node_modules/electron/dist/chrome-sandbox'), s = existsSync(caminho) ? statSync(caminho) : null;
  return s && s.uid === 0 && s.mode & 0o4000 ? '' : 'o chrome-sandbox do Electron não está configurado (dono root e modo 4755)';
}
const motivo = semElectron || semIsolamento(), semR = falta('Rscript') ? 'falta o R' : falta('pandoc') ? 'falta o Pandoc' : '';
test.skip(!!motivo, `App real não testado: ${motivo}.`);

let base: Awaited<ReturnType<typeof novaBase>>, a: Aberto;
test.beforeEach(async () => { base = await novaBase(); });
test.afterEach(async () => { await a?.fechar(); await base.apagar(); });
const abrir = async () => { a = await abrirApp(base.base); return new AppDeTeste(a.janela); };
const noDisco = async (pasta: string): Promise<Projeto> => JSON.parse(await readFile(join(base.projetos, pasta, 'projeto.json'), 'utf8'));
const pastas = async () => (await readdir(base.projetos, { withFileTypes: true })).filter(d => d.isDirectory() && d.name !== 'elementos').map(d => d.name);
/** Texto do PDF com a posição de cada palavra, em milímetros. */
function palavras(pdf: string) {
  const saida = spawnSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' }).stdout;
  return [...saida.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map(m => ({ x: +m[1]! * 25.4 / 72, y: +m[2]! * 25.4 / 72, texto: m[5]! }));
}

test('do documento em branco ao PDF: montar, errar, corrigir, gerar, fechar e reabrir', async () => {
  test.skip(!!semR, `PDF completo não testado: ${semR}.`);
  let app = await abrir(), { janela } = a;
  await app.botao('Novo documento').click();
  const nome = () => janela.getByRole('textbox', { name: 'Nome do projeto' });
  await nome().fill('Vendas do bairro'); await nome().press('Enter');

  await app.paleta('Texto').click();
  await janela.locator('.rd-bloco').nth(1).getByRole('textbox', { name: 'Texto' }).click();
  await janela.keyboard.press('Control+a');
  await janela.keyboard.type('Resumo com acentuação e çedilha.');
  await app.paleta('Código R').click();
  const bloco = janela.locator('.rd-bloco').nth(2), codigo = bloco.getByRole('textbox', { name: 'Código R' });
  await codigo.click(); await janela.keyboard.press('Control+a');
  await janela.keyboard.insertText('vendas <- c(10, 20, 36)\nmean(venda)');
  await janela.keyboard.press('Control+Enter');
  await expect(bloco.locator('.rd-erro-do-r--erro')).toContainText("objeto 'venda' não encontrado", { timeout: 30_000 });
  await expect(bloco.locator('.rd-codigo__linha--erro').first()).toBeVisible();

  // Com erro, o PDF não sai e a janela leva ao bloco.
  await app.botao('Gerar PDF').click();
  await expect(janela.getByRole('dialog', { name: 'O PDF não foi gerado' })).toBeVisible({ timeout: 30_000 });
  await app.botao('Corrigir o bloco').click();
  await codigo.click(); await janela.keyboard.press('Control+a');
  await janela.keyboard.insertText('vendas <- c(10, 20, 36)\nmean(vendas)\nbarplot(vendas)');
  await expect(bloco.locator('.rd-resultado')).toContainText('[1] 22', { timeout: 30_000 });
  await expect(bloco.locator('.rd-grafico img, img.rd-grafico')).toHaveJSProperty('complete', true);
  expect(await bloco.locator('.rd-grafico img, img.rd-grafico').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100);

  await app.botao('Gerar PDF').click();
  await expect(janela.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible({ timeout: 60_000 });
  await app.botao('Mostrar na pasta').click();
  const pdf = join(base.projetos, 'Vendas do bairro.pdf');
  await expect.poll(() => pedidos(a.app)).toContainEqual(['mostrar', pdf]);
  const texto = spawnSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).stdout;
  expect(texto).toMatch(/Resumo com acentuação e çedilha\.[\s\S]*mean\(vendas\)[\s\S]*\[1\] 22[\s\S]*Página 1 de 1/);
  expect(texto).not.toContain('não encontrado');
  await app.botao('Concluir').click();

  await fecharComoPessoa(a);
  const [pasta] = await pastas(), gravado = await noDisco(pasta!);
  expect(gravado.titulo).toBe('Vendas do bairro');
  app = await abrir(); ({ janela } = a);
  await expect(janela.getByRole('region', { name: 'Todos os projetos' }).getByRole('listitem')).toContainText('Pronto');
  await app.botao('Continuar').click();
  await expect(nome()).toHaveValue('Vendas do bairro');
  // O resultado guardado aparece sem rodar o R de novo.
  await expect(janela.locator('.rd-bloco').nth(2).locator('.rd-resultado')).toContainText('[1] 22');
  expect(await noDisco(pasta!)).toEqual(gravado);
  expect(a.problemas).toEqual([]);
});

for (const [modelo, graficos] of [['Em branco', 0], ['Relatório', 1], ['Painel', 2], ['Exercícios', 1]] as const)
  test(`modelo ${modelo} abre sem erros e sem nada cortado, com o R de verdade`, async () => {
    test.skip(!!semR, `Modelo não testado: ${semR}.`);
    const app = await abrir(), { janela } = a;
    await janela.getByRole('region', { name: 'Novo documento' }).getByRole('button', { name: new RegExp(`^${modelo}`) }).click();
    await expect(janela.getByText('Sem erros')).toBeVisible({ timeout: 30_000 });
    await expect(app.folhas.locator('.rd-grafico')).toHaveCount(graficos);
    await expect(janela.locator('.rd-selo')).toHaveCount(0);
    expect(a.problemas).toEqual([]);
  });

test('página livre: o que está em 18 × 113 mm na tela sai no mesmo lugar do PDF e da Prévia', async () => {
  test.skip(!!semR, `PDF completo não testado: ${semR}.`);
  const caixa = (id: string, x: number, y: number, palavra: string): Bloco => ({ tipo: 'texto', id, html: `<p>${palavra}</p>`, moldura: { x, y, largura: 60, altura: 20, alturaAutomatica: false } });
  const projeto: Projeto = {
    formato: 'rdarter/projeto', versao: 2, titulo: 'Posições', pagina: { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } },
    secoes: [{ id: 's1', modo: 'livre', blocos: [
      { tipo: 'forma', id: 'f1', forma: 'retangulo', estilo: { fundo: '#0f6b72' }, moldura: { x: 100, y: 200, largura: 60, altura: 40, alturaAutomatica: false } },
      caixa('a1', 18, 113, 'Alfa'), caixa('a2', 120, 30, 'Beta')] }],
  };
  await mkdir(join(base.projetos, 'Posições'), { recursive: true });
  await writeFile(join(base.projetos, 'Posições', 'projeto.json'), JSON.stringify(projeto));
  const app = await abrir(), { janela } = a;
  await app.botao('Continuar').click();
  // Posição do texto na folha da tela, em milímetros.
  const naTela = await janela.locator('#conteudo-a1 p').evaluate(p => {
    const faixa = document.createRange(); faixa.selectNodeContents(p);
    const t = faixa.getBoundingClientRect(), f = p.closest('[role=group][aria-label^="Página"]')!.getBoundingClientRect();
    return { x: (t.left - f.left) / f.width * 210, y: (t.top - f.top) / f.height * 297 };
  });
  await app.botao('Prévia', janela.getByRole('group', { name: 'Modo' })).click();
  const folha = janela.getByRole('img', { name: /^Página 1 de/ }).locator('canvas');
  await expect(folha).toHaveCount(1, { timeout: 60_000 });
  // O centro da forma, em 130 × 220 mm, está pintado na Prévia, e fora dela o papel é branco.
  const cor = (x: number, y: number) => folha.evaluate((c: HTMLCanvasElement, [x, y]) => [...c.getContext('2d')!.getImageData(Math.round(x! / 210 * c.width), Math.round(y! / 297 * c.height), 1, 1).data.slice(0, 3)], [x, y]);
  await expect.poll(() => cor(130, 220)).toEqual([15, 107, 114]);
  expect(await cor(90, 220)).toEqual([255, 255, 255]);

  await app.botao('Gerar PDF').click();
  await expect(janela.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible({ timeout: 60_000 });
  const pdf = join(base.projetos, 'Posições.pdf'), alfa = palavras(pdf).find(p => p.texto === 'Alfa')!, beta = palavras(pdf).find(p => p.texto === 'Beta')!;
  // A diferença aceita é de 0,3 mm. Na vertical, a caixa da palavra no PDF segue a fonte, e não a linha.
  expect(Math.abs(alfa.x - naTela.x)).toBeLessThan(0.3);
  expect(Math.abs(alfa.y - naTela.y)).toBeLessThan(1.5);
  expect(beta.x - alfa.x).toBeCloseTo(102, 0);
  expect(alfa.y - beta.y).toBeCloseTo(83, 0);
  // Bordas da forma na página impressa.
  const { stdout } = spawnSync('pdftoppm', ['-r', '127', '-png', '-f', '1', '-l', '1', pdf], { maxBuffer: 1 << 26 }), imagem = PNG.sync.read(stdout);
  const pintado = (x: number, y: number) => { const i = (Math.round(y * 5) * imagem.width + Math.round(x * 5)) * 4; return imagem.data[i]! < 60; };
  expect([pintado(100.6, 220), pintado(159.4, 220), pintado(130, 200.6), pintado(130, 239.4)]).toEqual([true, true, true, true]);
  expect([pintado(99.4, 220), pintado(160.6, 220), pintado(130, 199.4), pintado(130, 240.6)]).toEqual([false, false, false, false]);
  expect(a.problemas).toEqual([]);
});

test('importar HTML com CSS, JSON e imagem; o elemento continua lá ao reabrir', async () => {
  const arquivos = { 'Selo.html': '<div class="selo">{{mes}}</div><script>document.title="invadido"</script>', 'Selo.css': '.selo { color: rgb(1, 2, 3); }', 'nota.json': '', 'foto.png': PNG.sync.write(new PNG({ width: 40, height: 30, fill: true })), 'solto.css': 'p { color: red }' };
  arquivos['nota.json'] = JSON.stringify({ formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'nota', rotulo: 'Nota lateral', html: '<aside>{{texto}}</aside>', css: 'aside { padding: 4px }', campos: ['texto'], exemplo: { texto: 'Exemplo' } });
  const origem = join(base.base, 'baixados');
  await mkdir(origem);
  for (const [nome, dados] of Object.entries(arquivos)) await writeFile(join(origem, nome), dados);
  let app = await abrir();
  await app.botao('Novo documento').click();
  await escolher(a.app, ...Object.keys(arquivos).filter(n => n !== 'solto.css').map(n => join(origem, n)));
  await app.botao('Importar assets', app.barra).click();
  await expect(app.aviso).toContainText('3 elementos importados');
  // CSS sozinho não tem a que se juntar.
  await escolher(a.app, join(origem, 'solto.css'));
  await app.botao('Importar assets', app.barra).click();
  await expect(app.aviso).toContainText(/solto\.css \(falta o HTML\)/i);
  await app.barra.getByRole('button', { name: 'Selo', exact: true }).click();
  const elemento = a.janela.locator('.rd-bloco').last();
  await app.painel.getByRole('textbox', { name: 'Mes', exact: true }).fill('Março');
  await expect(elemento.locator('.selo')).toHaveText('Março');
  await expect(elemento.locator('.selo')).toHaveCSS('color', 'rgb(1, 2, 3)');
  await app.barra.getByRole('button', { name: 'foto', exact: true }).click();
  await expect.poll(() => a.janela.locator('.rd-bloco').last().locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(40);
  expect(await a.janela.title()).not.toContain('invadido');
  await expect(a.janela.getByText('Salvo', { exact: true })).toBeAttached();
  await fecharComoPessoa(a);

  app = await abrir();
  await app.botao('Elementos', app.barra).click();
  for (const nome of ['Selo', 'Nota lateral', 'foto']) await expect(a.janela.getByRole('article', { name: nome, exact: true })).toBeVisible();
  expect(a.problemas).toEqual([]);
});

test('configurações valem depois de fechar e abrir', async () => {
  let app = await abrir();
  await app.botao('Configurações', app.barra).click();
  await a.janela.getByRole('switch', { name: 'Testar enquanto escrevo' }).click();
  await a.janela.getByRole('combobox', { name: 'Tempo limite de cada bloco' }).selectOption('1 minuto');
  await fecharComoPessoa(a);
  app = await abrir();
  await app.botao('Configurações', app.barra).click();
  await expect(a.janela.getByRole('switch', { name: 'Testar enquanto escrevo' })).toHaveAttribute('aria-checked', 'false');
  await expect(a.janela.getByRole('combobox', { name: 'Tempo limite de cada bloco' }).locator('option:checked')).toHaveText('1 minuto');
});

test('casos difíceis em um PDF: título com aspas e emoji, crases no código, campo com etiqueta, CSS do elemento e gráfico em meia página', async () => {
  test.skip(!!semR, `PDF completo não testado: ${semR}.`);
  const titulo = 'Ação "1ª" ção 🚀';
  const projeto: Projeto = {
    formato: 'rdarter/projeto', versao: 2, titulo, pagina: { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } },
    secoes: [{ id: 's1', modo: 'fluxo', blocos: [
      { tipo: 'texto', id: 't1', html: '<p>Preto</p>' },
      { tipo: 'elemento', id: 'e1', modelo: 'faixa', campos: { valor: '<b>Campo</b>' }, copia: { html: '<p>{{valor}}</p><div class="faixa"></div>', css: 'p { color: #ff0000 } .faixa { height: 60px; background: #ff0000 }' } },
      { tipo: 'codigo', id: 'c1', r: 'cat("a ```b``` c")' },
      { tipo: 'codigo', id: 'c2', r: 'barplot(c(3, 1, 2), col = "#0000ff", border = NA)', largura: 'meia', mostrarCodigo: false },
    ] }],
  };
  await mkdir(join(base.projetos, 'dificil'), { recursive: true });
  await writeFile(join(base.projetos, 'dificil', 'projeto.json'), JSON.stringify(projeto));
  const app = await abrir(), { janela } = a;
  await app.botao('Continuar').click();
  await expect(janela.locator('#bloco-c1 .rd-resultado')).toContainText('a ```b``` c', { timeout: 30_000 });
  await app.botao('Gerar PDF').click();
  await expect(janela.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible({ timeout: 60_000 });
  const gerado = (await readdir(base.projetos)).filter(n => n.endsWith('.pdf'));
  expect(gerado).toHaveLength(1);
  expect(gerado[0]).toMatch(/^Ação .*1ª.* ção/);
  const pdf = join(base.projetos, gerado[0]!), texto = spawnSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).stdout;
  expect(texto).toContain('cat("a ```b``` c")');
  expect(texto).toMatch(/^.*a ```b``` c$/m);
  expect(texto).toContain('<b>Campo</b>');
  expect(texto).toMatch(/Ação "1ª" ção[\s\S]*Página 1 de 1/);
  const { stdout } = spawnSync('pdftoppm', ['-r', '100', '-png', '-l', '1', pdf], { maxBuffer: 1 << 26 }), { data, width, height } = PNG.sync.read(stdout);
  if (process.env.RDARTER_GUARDAR) await writeFile(process.env.RDARTER_GUARDAR, stdout);
  const caixa = (e: (r: number, g: number, b: number) => boolean) => {
    let [x0, y0, x1, y1] = [width, height, 0, 0];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; if (e(data[i]!, data[i + 1]!, data[i + 2]!)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    return { x0, y0, x1, y1 };
  };
  const vermelho = caixa((r, g, b) => r > 200 && g < 60 && b < 60), azul = caixa((r, g, b) => b > 200 && r < 60 && g < 60), preto = palavras(pdf).find(p => p.texto === 'Preto')!;
  // O vermelho fica dentro do elemento: o parágrafo de cima continua sem ele.
  expect(vermelho.y0 / height * 297).toBeGreaterThan(preto.y + 3);
  expect((vermelho.x1 - vermelho.x0) / width * 210).toBeCloseTo(174, -1);
  // As barras cabem na metade esquerda da página.
  expect(azul.x1).toBeGreaterThan(azul.x0);
  expect(azul.x1 / width * 210).toBeLessThan(105);
  expect(a.problemas).toEqual([]);
});

test('o app morre no meio da digitação: o projeto abre na última versão gravada', async () => {
  let app = await abrir();
  await app.botao('Novo documento').click();
  const nome = () => a.janela.getByRole('textbox', { name: 'Nome do projeto' });
  await nome().fill('Versão boa'); await nome().press('Enter');
  const [pasta] = await pastas();
  await expect.poll(async () => (await noDisco(pasta!)).titulo).toBe('Versão boa');
  await nome().fill('Versão perdida pela metade');
  const processo = a.app.process(), saiu = new Promise<void>(f => processo.once('exit', () => f()));
  processo.kill('SIGKILL');
  await saiu;
  // Gravada ou não a última mudança, o arquivo está inteiro.
  const { titulo } = await noDisco((await pastas())[0]!);
  expect(['Versão boa', 'Versão perdida pela metade']).toContain(titulo);
  app = await abrir();
  await app.botao('Continuar').click();
  await expect(nome()).toHaveValue(titulo);
});

test('A5 em paisagem, escolhido na Prévia, sai com essa medida no PDF', async () => {
  test.skip(!!semR, `PDF completo não testado: ${semR}.`);
  const app = await abrir(), { janela } = a;
  await app.botao('Novo documento').click();
  await app.botao('Prévia', janela.getByRole('group', { name: 'Modo' })).click();
  await app.botao('A5').click();
  await janela.getByRole('combobox', { name: 'Orientação' }).selectOption('paisagem');
  await app.botao('Gerar PDF').click();
  await expect(janela.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible({ timeout: 60_000 });
  const [nome] = (await readdir(base.projetos)).filter(n => n.endsWith('.pdf')), pdf = join(base.projetos, nome!);
  const [, largura, altura] = /Page size:\s+([\d.]+) x ([\d.]+)/.exec(spawnSync('pdfinfo', [pdf], { encoding: 'utf8' }).stdout)!;
  expect(Math.abs(+largura! * 25.4 / 72 - 210)).toBeLessThan(0.5);
  expect(Math.abs(+altura! * 25.4 / 72 - 148)).toBeLessThan(0.5);
  expect(palavras(pdf).map(p => p.texto).join(' ')).toContain('Documento sem título');
});
