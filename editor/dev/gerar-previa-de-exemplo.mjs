// Refaz editor/dev/previa-de-exemplo.pdf, que a ponte de memória devolve no lugar do PDF da Prévia.
// Rode depois de mudar estilos/documento.css ou o exemplo:  node editor/dev/gerar-previa-de-exemplo.mjs
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const RAIZ = resolve(import.meta.dirname, '../..'), pasta = await mkdtemp(join(tmpdir(), 'rdarter-previa-'));
const vite = await createServer({ root: RAIZ, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false } });
let navegador;
try {
  const [{ projetoParaHtml, paginaCss }, { RELATORIO_CORRIGIDO: projeto }, { rodarR }, { ELEMENTOS_DO_APP }] = await Promise.all(
    ['/nucleo/json-para-qmd.ts', '/editor/dev/exemplos.ts', '/editor/dev/r-simulado.ts', '/nucleo/modelos.ts'].map(m => vite.ssrLoadModule(m)));
  const fonte = (familia, arquivo, peso) => `@font-face{font-family:'${familia}';font-weight:${peso};src:url('${pathToFileURL(join(RAIZ, 'node_modules/@fontsource', arquivo))}')}`;
  const fontes = [['Inter', 'inter/files/inter-latin-400-normal.woff2', 400], ['Inter', 'inter/files/inter-latin-500-normal.woff2', 500], ['Inter', 'inter/files/inter-latin-600-normal.woff2', 600], ['Inter', 'inter/files/inter-latin-700-normal.woff2', 700],
    ['JetBrains Mono', 'jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', 400], ['Tinos', 'tinos/files/tinos-latin-400-normal.woff2', 400], ['Tinos', 'tinos/files/tinos-latin-700-normal.woff2', 700]].map(f => fonte(...f)).join('\n');
  const corpo = projetoParaHtml(projeto, Object.fromEntries(ELEMENTOS_DO_APP.map(e => [e.nome, e])), rodarR(projeto), r => r);
  const css = [fontes, await readFile(join(RAIZ, 'estilos/documento.css'), 'utf8'), paginaCss(projeto.pagina, projeto.titulo, '')].join('\n');
  const arquivo = join(pasta, 'documento.html');
  await writeFile(arquivo, `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${projeto.titulo}</title><style>${css}</style>${corpo}</html>`);
  navegador = await chromium.launch({ channel: 'chrome' });
  const pagina = await navegador.newPage();
  await pagina.goto(pathToFileURL(arquivo).href);
  await pagina.evaluate(() => document.fonts.ready);
  const pdf = await pagina.pdf({ preferCSSPageSize: true, printBackground: true, tagged: false });
  await writeFile(join(import.meta.dirname, 'previa-de-exemplo.pdf'), pdf);
  console.log(`previa-de-exemplo.pdf: ${(pdf.length / 1024).toFixed(0)} kB`);
} finally {
  await navegador?.close();
  await vite.close();
  await rm(pasta, { recursive: true, force: true });
}
