import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { formatoDaFonte, lerFonte } from '../../app/fonte';

const lora = (peso: number, estilo = 'normal') => readFileSync(`node_modules/@fontsource/lora/files/lora-latin-${peso}-${estilo}.woff2`);
it('lê nome, peso e itálico de WOFF2 e WOFF', () => {
  expect(lerFonte(lora(400))).toEqual({ formato: 'woff2', nome: 'Lora', peso: 400, italico: false });
  expect(lerFonte(lora(700, 'italic'))).toMatchObject({ nome: 'Lora', peso: 700, italico: true });
  expect(lerFonte(readFileSync('node_modules/@fontsource/lora/files/lora-latin-400-normal.woff'))).toMatchObject({ formato: 'woff', nome: 'Lora', peso: 400 });
});
/** TTF mínimo, só com as tabelas que o leitor consulta. */
function ttf({ nome = 'Minha Fonte', peso = 300, italico = false, variavel = false } = {}) {
  const texto = Buffer.from(nome, 'utf16le').swap16(), name = Buffer.alloc(18 + texto.length);
  name.writeUInt16BE(1, 2); name.writeUInt16BE(18, 4); name.writeUInt16BE(3, 6); name.writeUInt16BE(1, 12); name.writeUInt16BE(texto.length, 14); texto.copy(name, 18);
  const os2 = Buffer.alloc(96); os2.writeUInt16BE(peso, 4); os2.writeUInt16BE(italico ? 1 : 0, 62);
  const fvar = Buffer.alloc(36); fvar.writeUInt16BE(16, 4); fvar.writeUInt16BE(1, 8); fvar.writeUInt16BE(20, 10); fvar.write('wght', 16); fvar.writeInt32BE(100 * 65536, 20); fvar.writeInt32BE(900 * 65536, 28);
  const tabelas: [string, Buffer][] = [['OS/2', os2], ['name', name], ...(variavel ? [['fvar', fvar] as [string, Buffer]] : [])];
  const topo = Buffer.alloc(12 + tabelas.length * 16); topo.writeUInt32BE(0x10000, 0); topo.writeUInt16BE(tabelas.length, 4);
  let em = topo.length;
  tabelas.forEach(([t, d], i) => { topo.write(t, 12 + i * 16, 'latin1'); topo.writeUInt32BE(em, 20 + i * 16); topo.writeUInt32BE(d.length, 24 + i * 16); em += d.length; });
  return Buffer.concat([topo, ...tabelas.map(t => t[1])]);
}
it('lê TTF, também o variável', () => {
  expect(lerFonte(ttf({ italico: true }))).toEqual({ formato: 'ttf', nome: 'Minha Fonte', peso: 300, italico: true });
  expect(lerFonte(ttf({ variavel: true }))).toMatchObject({ peso: 100, pesoMaximo: 900 });
});
it('o nome lido não carrega código para o CSS', () => {
  expect(lerFonte(ttf({ nome: `A'; } body { x: "` })).nome).toBe('A body x');
  expect(lerFonte(ttf({ nome: '"""' })).nome).toBe(null);
});
it('recusa o que não é fonte e o arquivo cortado', () => {
  expect(() => formatoDaFonte(Buffer.from('<svg/>'))).toThrow('não é uma fonte');
  expect(() => lerFonte(ttf().subarray(0, 60))).toThrow('incompleto');
  expect(() => lerFonte(lora(400).subarray(0, 900))).toThrow('incompleto');
  expect(() => lerFonte(Buffer.concat([Buffer.from('wOFF'), deflateSync('x')]))).toThrow();
});
