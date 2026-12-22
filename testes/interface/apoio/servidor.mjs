// Constrói o editor com a entrada dos testes e serve em uma porta local. É a construção de verdade, com a política de conteúdo do index.html.
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { build } from 'vite';

const RAIZ = resolve(import.meta.dirname, '../../..'), PORTA = Number(process.env.RDARTER_PORTA_DE_TESTE ?? 5199);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.pdf': 'application/pdf' };

const pasta = await mkdtemp(join(tmpdir(), 'rdarter-interface-'));
process.on('exit', () => rmSync(pasta, { recursive: true, force: true }));
for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sinal, () => process.exit(0));

const entradaDosTestes = {
  name: 'rdarter-entrada-dos-testes',
  transformIndexHtml: { order: 'pre', handler: html => {
    const novo = html.replace('/editor/principal.tsx', '/testes/interface/apoio/principal.ts');
    if (novo === html) throw new Error('index.html mudou: não achei a entrada do editor.');
    return novo;
  } },
};
try {
  await build({ root: RAIZ, configFile: join(RAIZ, 'vite.config.ts'), mode: 'teste', logLevel: 'error', plugins: [entradaDosTestes], build: { outDir: pasta, emptyOutDir: true } });
} catch (e) { await rm(pasta, { recursive: true, force: true }); throw e; }

createServer(async (req, res) => {
  const arquivo = normalize(join(pasta, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
  try {
    if (!arquivo.startsWith(pasta + sep)) throw new Error('fora da pasta');
    res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(await readFile(arquivo));
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}).listen(PORTA, '127.0.0.1', () => console.log(`Editor de teste em http://127.0.0.1:${PORTA}`));
