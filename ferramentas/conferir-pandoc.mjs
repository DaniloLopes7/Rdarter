// Sem o Pandoc na pasta, o electron-builder só avisa e gera um instalador que não faz PDF. Aqui a geração para.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

// Pandoc 3.7.0.2, baixado da página oficial em 21/12/2026. Trocou a versão? Atualize as somas.
const SOMAS = {
  linux: '02a59bd935b02364e6dee67093874532c096adcb60374a53a0f3ba5310ab1229',
  windows: '805c46254def553373790ba158e5634cf714e9785a0e5cfadeadb03b60413248',
};

const sistema = process.argv[2], programa = `recursos/pandoc/${sistema}/${sistema === 'windows' ? 'pandoc.exe' : 'pandoc'}`;
const parar = texto => { console.error(texto); process.exit(1); };
if (!['linux', 'windows'].includes(sistema)) parar('Diga o sistema: linux ou windows.');
if (!existsSync(programa)) parar(`Falta o Pandoc em ${programa}. Veja "Gerar os instaladores" em docs/desenvolvimento.md.`);
for (const aviso of ['COPYRIGHT', 'COPYING.rtf']) if (!existsSync(`recursos/pandoc/${sistema}/${aviso}`)) parar(`Falta o arquivo ${aviso} do Pandoc. A licença dele (GPL) precisa ir junto.`);
const dados = readFileSync(programa), inicio = dados.subarray(0, 4);
if (sistema === 'windows' ? inicio.toString('latin1', 0, 2) !== 'MZ' : inicio.toString('latin1', 1, 4) !== 'ELF') parar(`${programa} não é um programa para ${sistema}.`);
if (createHash('sha256').update(dados).digest('hex') !== SOMAS[sistema]) parar(`${programa} não é o Pandoc conferido para esta versão. Baixe de novo ou atualize a soma em ferramentas/conferir-pandoc.mjs.`);
if (sistema === process.platform) {
  // O Pandoc das distribuições depende de bibliotecas do sistema, e o do instalador precisa rodar sozinho.
  if (/=> (?!\/(usr\/)?lib\S*\/(x86_64-linux-gnu\/)?(libc|libm|libdl|librt|libpthread|libutil)\.)/.test(execFileSync('sh', ['-c', 'ldd "$0" 2>&1 || true', programa], { encoding: 'utf8' }))) parar('Este Pandoc depende de bibliotecas do sistema. Use o da página oficial.');
  console.log(execFileSync(programa, ['--version'], { encoding: 'utf8' }).split('\n')[0]);
}
