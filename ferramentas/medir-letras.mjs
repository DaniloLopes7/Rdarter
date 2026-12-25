// Mede a largura de cada letra das fontes do app e escreve nucleo/larguras.ts.
// Uso: node ferramentas/medir-letras.mjs. Precisa do Electron do projeto. Rode de novo só quando entrar uma fonte nova.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const raiz = resolve(import.meta.dirname, '..'), obra = await mkdtemp(join(tmpdir(), 'rdarter-letras-'));
/** Do espaço ao til. Uma letra com acento tem a largura da letra sem ele. */
const LETRAS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
try {
  const pacote = join(obra, 'fontes.cjs');
  await build({ stdin: { contents: "export { FONTES_DO_APP } from './nucleo/fontes';", resolveDir: raiz, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: pacote, logLevel: 'error' });
  const { FONTES_DO_APP } = (await import(pacote)).default, fontes = [];
  for (const f of FONTES_DO_APP) {
    const pesos = [f.pesos.includes(400) ? 400 : f.pesos[0], f.pesos.at(-1)], pasta = f.pacote ? join(raiz, 'node_modules/@fontsource', f.pacote, 'files') : join(raiz, 'estilos/fontes');
    const dados = await Promise.all(pesos.map(p => readFile(join(pasta, `${f.arquivo}-${p}-normal.woff2`), 'base64')));
    fontes.push({ nome: f.nome, pesos, dados });
  }
  await writeFile(join(obra, 'fontes.json'), JSON.stringify({ fontes, LETRAS }));
  await writeFile(join(obra, 'package.json'), '{"main":"principal.cjs"}');
  await writeFile(join(obra, 'principal.cjs'), `
const { app, BrowserWindow } = require('electron'), fs = require('node:fs'), path = require('node:path');
app.whenReady().then(async () => {
  const j = new BrowserWindow({ show: false, webPreferences: { offscreen: true, sandbox: true, contextIsolation: true } });
  await j.loadURL('data:text/html,<meta charset=utf-8>');
  const { fontes, LETRAS } = JSON.parse(fs.readFileSync(path.join(__dirname, 'fontes.json'), 'utf8')), saida = [];
  for (const f of fontes) saida.push([f.nome, await j.webContents.executeJavaScript('(' + (async (f, LETRAS) => {
    const l = document.createElement('canvas').getContext('2d'), r = [];
    for (const [i, d] of f.dados.entries()) {
      const nome = 'medida-' + i + '-' + Math.random().toString(36).slice(2), ff = new FontFace(nome, 'url(data:font/woff2;base64,' + d + ')');
      document.fonts.add(await ff.load()); l.font = '1000px ' + nome;
      r.push([...LETRAS].map(c => Math.round(l.measureText(c).width / 10)));
    }
    return r;
  }).toString() + ')(' + JSON.stringify(f) + ',' + JSON.stringify(LETRAS) + ')')]);
  fs.writeFileSync(path.join(__dirname, 'saida.json'), JSON.stringify(saida)); app.exit(0);
});`);
  // Sem tela: nada aparece para quem está usando o computador.
  const electron = createRequire(import.meta.url)('electron'), { DISPLAY: _d, WAYLAND_DISPLAY: _w, ...ambiente } = process.env;
  await new Promise((ok, falhar) => spawn(electron, [obra, '--ozone-platform=headless'], { env: ambiente, stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', c => (c || !existsSync(join(obra, 'saida.json')) ? falhar(Error('O Electron saiu com ' + c)) : ok())));
  const saida = JSON.parse(await readFile(join(obra, 'saida.json'), 'utf8'));
  // Dois algarismos por letra, em centésimos do tamanho. 99 é o teto, e só o traço longo e o arroba chegam perto.
  const cifra = l => l.map(n => String(Math.min(n, 99)).padStart(2, '0')).join('');
  await writeFile(join(raiz, 'nucleo/larguras.ts'), `// Gerado por ferramentas/medir-letras.mjs. Não edite.
/** Largura de cada letra, do espaço ao til, em centésimos do tamanho: no peso normal e quantas vezes maior é o peso mais forte. */
export const LARGURAS: Record<string, readonly [letras: string, forte: number, pesoForte: number]> = {
${saida.map(([nome, [a, b]], i) => `  '${nome}': ['${cifra(a)}', ${(b.reduce((x, y) => x + y) / a.reduce((x, y) => x + y)).toFixed(3)}, ${fontes[i].pesos[1]}],`).join('\n')}
};
`);
} finally { await rm(obra, { recursive: true, force: true }); }
