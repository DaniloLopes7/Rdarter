// Compara as telas do editor com as capturas do protótipo em testes/referencia/.
//   node ferramentas/comparar-telas.mjs [Tela…] [--largura 1440,1200] [--limite 2] [--saida pasta]
// Sem nomes, compara as 11 telas. Grava <Tela>-<largura>.png (atual) e -diferenca.png na pasta de saída.
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { build } from 'vite';

const RAIZ = resolve(import.meta.dirname, '..');
const TELAS = ['Inicio', 'Projetos', 'Main', 'CorrigirErro', 'PaginaLivre', 'Elementos', 'CriarElemento', 'CorGradiente', 'PreviaPDF', 'GerarPDF', 'Configuracoes'];
const TAMANHOS = { 1440: [1440, 930], 1200: [1200, 800], 1024: [1024, 640] };
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };

const { values: op, positionals } = parseArgs({ allowPositionals: true, options: { largura: { type: 'string' }, limite: { type: 'string' }, saida: { type: 'string' } } });
const telas = positionals.length ? positionals : TELAS, larguras = (op.largura?.split(',') ?? Object.keys(TAMANHOS)).map(Number);
const ruim = telas.find(t => !TELAS.includes(t)) ?? larguras.find(l => !TAMANHOS[l]);
if (ruim) { console.error(`Não conheço "${ruim}". Telas: ${TELAS.join(', ')}. Larguras: ${Object.keys(TAMANHOS).join(', ')}.`); process.exit(2); }
const saida = resolve(op.saida ?? join(tmpdir(), 'rdarter-comparacao'));

const inicio = performance.now(), pasta = await mkdtemp(join(tmpdir(), 'rdarter-editor-'));
let servidor, navegador;
try {
  await mkdir(saida, { recursive: true });
  await build({ root: RAIZ, configFile: join(RAIZ, 'vite.config.ts'), mode: 'teste', logLevel: 'error', build: { outDir: pasta, emptyOutDir: true } });
  servidor = createServer(async (req, res) => {
    const arquivo = normalize(join(pasta, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
    try {
      if (!arquivo.startsWith(pasta + sep)) throw new Error('fora da pasta');
      res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' }).end(await readFile(arquivo));
    } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
  });
  await new Promise(f => servidor.listen(0, '127.0.0.1', f));
  const endereco = `http://127.0.0.1:${servidor.address().port}`;
  navegador = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });

  const fila = telas.flatMap(tela => larguras.map(largura => ({ tela, largura }))), resultados = [];
  const trabalhar = async () => {
    for (let item; (item = fila.shift());) resultados.push(await comparar(navegador, endereco, item));
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism(), fila.length) }, trabalhar));

  console.log(`\n${'Tela'.padEnd(16)}${larguras.map(l => String(l).padStart(9)).join('')}`);
  for (const tela of telas) console.log(tela.padEnd(16) + larguras.map(l => `${resultados.find(r => r.tela === tela && r.largura === l).diferenca.toFixed(2)}%`.padStart(9)).join(''));
  const erros = resultados.flatMap(r => r.erros.map(e => `${r.tela} ${r.largura}: ${e}`));
  if (erros.length) console.log(`\nErros na janela:\n${[...new Set(erros)].join('\n')}`);
  console.log(`\nImagens em ${saida} (${((performance.now() - inicio) / 1000).toFixed(1)} s)`);
  if (erros.length || (op.limite && resultados.some(r => r.diferenca > Number(op.limite)))) process.exitCode = 1;
} finally {
  await navegador?.close();
  servidor?.closeAllConnections();
  servidor?.close();
  await rm(pasta, { recursive: true, force: true });
}

async function comparar(navegador, endereco, { tela, largura }) {
  const [width, height] = TAMANHOS[largura], erros = [];
  const contexto = await navegador.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'pt-BR' }), pagina = await contexto.newPage();
  pagina.on('pageerror', e => erros.push(e.message));
  pagina.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  try {
    await pagina.goto(`${endereco}/?tela=${tela}`);
    await pagina.locator('.rd-janela > *').first().waitFor({ state: 'attached' });
    // O protótipo mostra a janela como um cartão. O app ocupa a janela toda.
    await pagina.addStyleTag({ content: '.rd-fora { padding: 8px; background: #e2e4e8 } .rd-janela { border: 4px solid #fff; border-radius: 24px } .rd-cabecalho--marca > img, .rd-inicio__marca > img { transform: none !important }' });
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForLoadState('networkidle');
    if (await pagina.evaluate(() => document.documentElement.scrollWidth > innerWidth)) erros.push('a página rola para o lado');
    const nome = join(saida, `${tela}-${largura}`), atual = PNG.sync.read(await pagina.screenshot({ path: `${nome}.png`, caret: 'hide' }));
    const referencia = PNG.sync.read(await readFile(join(RAIZ, 'testes/referencia', `${tela}-${largura}.png`)));
    if (referencia.width !== atual.width || referencia.height !== atual.height) return { tela, largura, diferenca: 100, erros: [...erros, `a referência tem ${referencia.width}x${referencia.height}`] };
    const diferenca = new PNG({ width, height }), pontos = pixelmatch(referencia.data, atual.data, diferenca.data, width, height, { threshold: 0.1 });
    await writeFile(`${nome}-diferenca.png`, PNG.sync.write(diferenca));
    return { tela, largura, diferenca: pontos / (width * height) * 100, erros };
  } finally { await contexto.close(); }
}
