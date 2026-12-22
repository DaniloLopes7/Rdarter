import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

/** Lê um .zip pequeno e de origem conhecida, como o .docx que o Pandoc acabou de gravar. */
export function lerZip(b: Buffer): Map<string, Buffer> {
  const arquivos = new Map<string, Buffer>(), fim = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (fim < 0) throw Error('O arquivo não é um .zip.');
  let p = b.readUInt32LE(fim + 16);
  for (let i = b.readUInt16LE(fim + 10); i > 0; i--) {
    const metodo = b.readUInt16LE(p + 10), tamanho = b.readUInt32LE(p + 20), nome = b.readUInt16LE(p + 28), local = b.readUInt32LE(p + 42);
    const inicio = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), dados = b.subarray(inicio, inicio + tamanho);
    arquivos.set(b.toString('utf8', p + 46, p + 46 + nome), metodo === 8 ? inflateRawSync(dados) : Buffer.from(dados));
    p += 46 + nome + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return arquivos;
}
export function escreverZip(arquivos: Map<string, Buffer>): Buffer {
  const partes: Buffer[] = [], lista: Buffer[] = [];
  let lugar = 0;
  for (const [nome, dados] of arquivos) {
    const n = Buffer.from(nome), comprimido = deflateRawSync(dados), comum = Buffer.alloc(26);
    comum.writeUInt16LE(20, 0); comum.writeUInt16LE(0x800, 2); comum.writeUInt16LE(8, 4); comum.writeUInt16LE(0x21, 8);
    comum.writeUInt32LE(crc32(dados), 10); comum.writeUInt32LE(comprimido.length, 14); comum.writeUInt32LE(dados.length, 18); comum.writeUInt16LE(n.length, 22);
    const central = Buffer.alloc(46);
    central.write('PK\x01\x02', 'latin1'); central.writeUInt16LE(20, 4); comum.copy(central, 6); central.writeUInt32LE(lugar, 42);
    lista.push(central, n);
    const local = [Buffer.from('PK\x03\x04', 'latin1'), comum, n, comprimido];
    partes.push(...local);
    lugar += local.reduce((s, x) => s + x.length, 0);
  }
  const indice = Buffer.concat(lista), fim = Buffer.alloc(22);
  fim.write('PK\x05\x06', 'latin1'); fim.writeUInt16LE(arquivos.size, 8); fim.writeUInt16LE(arquivos.size, 10); fim.writeUInt32LE(indice.length, 12); fim.writeUInt32LE(lugar, 16);
  return Buffer.concat([...partes, indice, fim]);
}
