import { brotliDecompressSync, inflateSync } from 'node:zlib';
import { nomeDeFonteValido } from '../nucleo/fontes';

export type FormatoDeFonte = 'ttf' | 'otf' | 'woff' | 'woff2';
export interface DadosDaFonte { nome: string | null; peso: number; pesoMaximo?: number; italico: boolean; formato: FormatoDeFonte }
const LIMITE = 60_000_000;
/** Pela assinatura, e não pela extensão. */
export function formatoDaFonte(dados: Uint8Array): FormatoDeFonte {
  const inicio = Buffer.from(dados.subarray(0, 4)).toString('latin1');
  if (inicio === 'wOF2') return 'woff2';
  if (inicio === 'wOFF') return 'woff';
  if (inicio === 'OTTO') return 'otf';
  if (inicio === '\0\x01\0\0' || inicio === 'true') return 'ttf';
  throw Error('O arquivo não é uma fonte compatível.');
}
type Tabelas = (nome: string) => Buffer | undefined;
function tabelasSoltas(b: Buffer, woff: boolean): Tabelas {
  const n = b.readUInt16BE(woff ? 12 : 4), base = woff ? 44 : 12, passo = woff ? 20 : 16;
  return (nome) => {
    for (let i = 0; i < n; i++) {
      const p = base + i * passo;
      if (b.toString('latin1', p, p + 4) !== nome) continue;
      const de = b.readUInt32BE(p + (woff ? 4 : 8)), tamanho = b.readUInt32BE(p + (woff ? 8 : 12)), original = woff ? b.readUInt32BE(p + 12) : tamanho;
      const parte = b.subarray(de, de + tamanho);
      return tamanho < original ? inflateSync(parte, { maxOutputLength: LIMITE }) : parte;
    }
    return undefined;
  };
}
// Ordem fixa da norma do WOFF2: o arquivo guarda só o número da tabela.
const CONHECIDAS = ('cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG_ sbix ' +
  'acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill').split(' ').map((t) => t.replace('_', ' '));
function tabelasDoWoff2(b: Buffer): Tabelas {
  let p = 48;
  const numero = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) { const c = b.readUInt8(p++); v = v * 128 + (c & 127); if (!(c & 128)) return v; }
    throw Error('Fonte WOFF2 inválida.');
  };
  const lugares = new Map<string, [number, number]>();
  let de = 0;
  for (let i = b.readUInt16BE(12); i > 0; i--) {
    const marca = b.readUInt8(p++), indice = marca & 63, versao = marca >> 6;
    let nome = CONHECIDAS[indice];
    if (indice === 63) { nome = b.toString('latin1', p, p + 4); p += 4; }
    let tamanho = numero();
    // glyf e loca vêm transformadas por padrão; nas outras, só quando a versão não é zero.
    if (nome === 'glyf' || nome === 'loca' ? versao !== 3 : versao !== 0) tamanho = numero();
    lugares.set(nome ?? '', [de, de + tamanho]);
    de += tamanho;
  }
  const tudo = brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20)), { maxOutputLength: LIMITE });
  return (nome) => { const l = lugares.get(nome); return l && tudo.subarray(...l); };
}
function lerNome(t: Buffer | undefined): string | null {
  if (!t) return null;
  const textos = t.readUInt16BE(4), achados = new Map<number, string>();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const p = 6 + i * 12, plataforma = t.readUInt16BE(p), id = t.readUInt16BE(p + 6);
    if (id !== 1 && id !== 16) continue;
    const dados = t.subarray(textos + t.readUInt16BE(p + 10), textos + t.readUInt16BE(p + 10) + t.readUInt16BE(p + 8));
    const texto = plataforma === 1 ? dados.toString('latin1') : Buffer.from(dados).swap16().toString('utf16le');
    if (plataforma === 3 || !achados.has(id)) achados.set(id, texto);
  }
  // O 16 é o nome da família inteira; o 1 junta o peso ao nome, como "Lora Medium".
  return achados.get(16) ?? achados.get(1) ?? null;
}
export function lerFonte(dados: Uint8Array): DadosDaFonte {
  const formato = formatoDaFonte(dados), b = Buffer.from(dados);
  try {
    const tabela = formato === 'woff2' ? tabelasDoWoff2(b) : tabelasSoltas(b, formato === 'woff');
    const os2 = tabela('OS/2'), fvar = tabela('fvar'), nome = lerNome(tabela('name'))?.normalize('NFC').replace(/[^\p{L}\p{M}\d._-]+/gu, ' ').trim().slice(0, 80) ?? null;
    const r: DadosDaFonte = { formato, nome: nomeDeFonteValido(nome) ? nome : null, peso: Math.min(1000, Math.max(1, os2?.readUInt16BE(4) ?? 400)), italico: !!(os2 && os2.readUInt16BE(62) & 1) };
    if (fvar) {
      const inicio = fvar.readUInt16BE(4), tamanho = fvar.readUInt16BE(10);
      for (let i = 0; i < fvar.readUInt16BE(8); i++) {
        const p = inicio + i * tamanho;
        if (fvar.toString('latin1', p, p + 4) === 'wght') { r.peso = fvar.readInt32BE(p + 4) / 65536; r.pesoMaximo = fvar.readInt32BE(p + 12) / 65536; }
      }
    }
    return r;
  } catch (e) { throw Error('O arquivo da fonte está incompleto.', { cause: e }); }
}
