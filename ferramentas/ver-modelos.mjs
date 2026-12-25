// Gera o PDF de cada modelo novo e uma folha com todas as páginas, para conferir a olho.
// Uso: node ferramentas/ver-modelos.mjs <pasta de saída> [chave ...]
import { execFile } from 'node:child_process';
import { copyFile, mkdir, rm, writeFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const rodar = promisify(execFile), raiz = resolve(import.meta.dirname, '..'), [saida, ...chaves] = process.argv.slice(2);
if (!saida) throw Error('Diga a pasta de saída.');
const destino = resolve(saida), pacote = join(destino, '.modelos.cjs');
await mkdir(destino, { recursive: true });
await build({ stdin: { contents: "export { MODELOS_NOVOS } from './nucleo/modelos/novos'; export { validarProjeto } from './nucleo/validar'; export { imagensDoApp, imagemDoApp } from './nucleo/imagens-do-app';", resolveDir: raiz, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: pacote, logLevel: 'error' });
const { MODELOS_NOVOS, validarProjeto, imagensDoApp, imagemDoApp } = (await import(pacote)).default;
const fila = MODELOS_NOVOS.filter(m => !chaves.length || chaves.includes(m.chave)), { DISPLAY: _d, WAYLAND_DISPLAY: _w, ...ambiente } = process.env;
let ruim = false;
/** Junta as páginas em uma imagem só. Precisa da Pillow, do Python. */
const FOLHA = `
import sys
from PIL import Image
paginas = [Image.open(a).convert('RGB') for a in sys.argv[3:]]
colunas, vao = int(sys.argv[2]), 14
w, h = max(p.width for p in paginas), max(p.height for p in paginas)
linhas = -(-len(paginas) // colunas)
folha = Image.new('RGB', (min(colunas, len(paginas)) * (w + vao) + vao, linhas * (h + vao) + vao), '#8b8f98')
for i, p in enumerate(paginas): folha.paste(p, (vao + i % colunas * (w + vao), vao + i // colunas * (h + vao)))
folha.save(sys.argv[1])
`;

async function fazer(m) {
  const pasta = join(destino, m.chave), r = validarProjeto(m.criar());
  if (!r.ok) throw Error(`${r.mensagem} (${r.bloco ?? 'sem bloco'})`);
  await rm(pasta, { recursive: true, force: true });
  await mkdir(join(pasta, 'imagens'), { recursive: true });
  for (const nome of imagensDoApp(r.projeto)) await copyFile(join(raiz, 'recursos/modelos', nome + '.jpg'), join(pasta, imagemDoApp(nome)));
  await writeFile(join(pasta, 'projeto.json'), JSON.stringify(r.projeto));
  await rodar(process.execPath, [join(raiz, 'dist/cli/rdarter.mjs'), 'pdf', join(pasta, 'projeto.json')], { env: ambiente, timeout: 90000 });
  const { stdout } = await rodar(process.execPath, [join(raiz, 'dist/cli/rdarter.mjs'), 'testar', join(pasta, 'projeto.json')], { env: ambiente, timeout: 90000, maxBuffer: 1e8 }).catch(e => e);
  const falas = String(stdout).trim().split('\n').map(l => JSON.parse(l)).flatMap(({ id, resultado: b }) => [...(b.saida ?? []), ...(b.avisos ?? []), ...(b.erros ?? [])].map(x => `${id}: ${typeof x === 'string' ? x : x.mensagem}`));
  if (falas.length) throw Error('O R disse: ' + falas.slice(0, 4).join(' | '));
  const pdf = (await readdir(pasta)).find(n => n.endsWith('.pdf'));
  await rodar('pdftoppm', ['-r', '80', '-png', join(pasta, pdf), join(pasta, 'p')]);
  const paginas = (await readdir(pasta)).filter(n => /^p-\d+\.png$/.test(n)).sort();
  await rodar('python3', ['-c', FOLHA, join(destino, m.chave + '.png'), r.projeto.pagina.orientacao === 'paisagem' ? '2' : '4', ...paginas.map(n => join(pasta, n))]);
  const previstas = m.paginas.length;
  return `${paginas.length} páginas${paginas.length === previstas ? '' : `, mas a descrição fala em ${previstas}`}`;
}
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let m = fila.shift(); m; m = fila.shift()) {
    try { console.log(m.chave.padEnd(14), await fazer(m)); }
    catch (e) { ruim = true; console.log(m.chave.padEnd(14), 'FALHOU:', String(e.stderr || e.message).trim().slice(-600)); }
  }
}));
if (ruim) process.exitCode = 1;
