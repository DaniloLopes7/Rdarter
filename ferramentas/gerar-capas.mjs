// Faz a capa de cada modelo: a primeira página do PDF de verdade, em WebP.
// Uso: node ferramentas/gerar-capas.mjs [chave ...]. Precisa de npm run build, do R, do pdftoppm e da Pillow (Python).
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const rodar = promisify(execFile), raiz = resolve(import.meta.dirname, '..'), chaves = process.argv.slice(2), destino = join(raiz, 'editor/projetos/capas');
const obra = await mkdtemp(join(tmpdir(), 'rdarter-capas-')), pacote = join(obra, 'modelos.cjs'), { DISPLAY: _d, WAYLAND_DISPLAY: _w, ...ambiente } = process.env;
const REDUZIR = 'import sys; from PIL import Image; i = Image.open(sys.argv[1]).convert("RGB"); i.thumbnail((640, 480), Image.LANCZOS); i.save(sys.argv[2], quality=82, method=6)';
try {
  await build({ stdin: { contents: "export { MODELOS_NOVOS } from './nucleo/modelos/novos'; export { imagensDoApp, imagemDoApp } from './nucleo/imagens-do-app'; export { resumoDaCapa } from './nucleo/modelos/resumo-da-capa';", resolveDir: raiz, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: pacote, logLevel: 'error' });
  const { MODELOS_NOVOS, imagensDoApp, imagemDoApp, resumoDaCapa } = (await import(pacote)).default;
  await mkdir(destino, { recursive: true });
  const indice = JSON.parse(await readFile(join(destino, 'indice.json'), 'utf8').catch(() => '{}')), novo = {};
  for (const m of MODELOS_NOVOS) novo[m.chave] = resumoDaCapa(m.criar());
  const existentes = new Set(await readdir(destino));
  const fila = MODELOS_NOVOS.filter(m => chaves.length ? chaves.includes(m.chave) : indice[m.chave] !== novo[m.chave] || !existentes.has(m.chave + '.webp'));
  const fazer = async m => {
    const p = m.criar(), pasta = join(obra, m.chave);
    p.secoes = p.secoes.slice(0, 1);
    await mkdir(join(pasta, 'imagens'), { recursive: true });
    for (const nome of imagensDoApp(p)) await copyFile(join(raiz, 'recursos/modelos', nome + '.jpg'), join(pasta, imagemDoApp(nome)));
    await writeFile(join(pasta, 'projeto.json'), JSON.stringify(p));
    await rodar(process.execPath, [join(raiz, 'dist/cli/rdarter.mjs'), 'pdf', join(pasta, 'projeto.json')], { env: ambiente, timeout: 90000 });
    const pdf = (await readdir(pasta)).find(n => n.endsWith('.pdf'));
    await rodar('pdftoppm', ['-r', '110', '-f', '1', '-l', '1', '-singlefile', '-png', join(pasta, pdf), join(pasta, 'capa')]);
    await rodar('python3', ['-c', REDUZIR, join(pasta, 'capa.png'), join(destino, m.chave + '.webp')]);
    indice[m.chave] = novo[m.chave];
    console.log(m.chave);
  };
  await Promise.all(Array.from({ length: 4 }, async () => { for (let m = fila.shift(); m; m = fila.shift()) await fazer(m); }));
  for (const n of existentes) if (n.endsWith('.webp') && !Object.hasOwn(novo, n.slice(0, -5))) await rm(join(destino, n));
  await writeFile(join(destino, 'indice.json'), JSON.stringify(Object.fromEntries(Object.keys(novo).filter(k => indice[k]).map(k => [k, indice[k]])), null, 1) + '\n');
} finally { await rm(obra, { recursive: true, force: true }); }
