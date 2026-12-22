import type { BlocoTabela } from '../../nucleo/tipos';

export type Alinhamento = 'left' | 'center' | 'right';
type Parte = Pick<BlocoTabela, 'linhas' | 'alinhamentos' | 'estilo'>;

export const totalDeColunas = (linhas: readonly string[][]) => Math.max(1, ...linhas.map(l => l.length));
/** Todas as linhas com o mesmo número de células, e pelo menos uma célula. */
const completar = (linhas: string[][]): string[][] => {
  const n = totalDeColunas(linhas);
  return (linhas.length ? linhas : [[]]).map(l => l.length === n ? l : [...l, ...Array<string>(n - l.length).fill('')]);
};
const inserirEm = <T,>(lista: readonly T[], em: number, x: T) => [...lista.slice(0, em), x, ...lista.slice(em)];
const mover = <T,>(lista: readonly T[], de: number, para: number) => {
  const resto = lista.filter((_, i) => i !== de);
  return inserirEm(resto, para, lista[de]!);
};
/** Coluna sem alinhamento próprio segue o do bloco. */
const base = (b: Parte): Alinhamento => b.estilo?.alinhamento === 'justify' ? 'left' : b.estilo?.alinhamento ?? 'left';
/** Repete em `alinhamentos` a mudança feita nas colunas. Sem alinhamento definido, continua sem. */
function colunas<B extends Parte>(b: B, f: <T>(lista: readonly T[], vazio: T) => T[]): B {
  const linhas = completar(b.linhas), n = totalDeColunas(linhas);
  const nova = { ...b, linhas: linhas.map(l => f(l, '')) };
  if (b.alinhamentos) nova.alinhamentos = f<Alinhamento>(Array.from({ length: n }, (_, j) => b.alinhamentos![j] ?? base(b)), base(b));
  return nova;
}

export const escreverCelula = <B extends Parte>(b: B, i: number, j: number, texto: string): B => ({ ...b, linhas: completar(b.linhas).map((l, y) => y === i ? l.map((c, x) => x === j ? texto : c) : l) });
export function inserirLinha<B extends Parte>(b: B, em: number): B {
  const linhas = completar(b.linhas);
  return { ...b, linhas: inserirEm(linhas, em, Array<string>(totalDeColunas(linhas)).fill('')) };
}
export const moverLinha = <B extends Parte>(b: B, de: number, para: number): B => para < 0 || para >= b.linhas.length ? b : { ...b, linhas: mover(completar(b.linhas), de, para) };
export const excluirLinha = <B extends Parte>(b: B, i: number): B => b.linhas.length < 2 ? b : { ...b, linhas: b.linhas.filter((_, y) => y !== i) };
export const inserirColuna = <B extends Parte>(b: B, em: number): B => colunas(b, (l, vazio) => inserirEm(l, em, vazio));
export const moverColuna = <B extends Parte>(b: B, de: number, para: number): B => para < 0 || para >= totalDeColunas(b.linhas) ? b : colunas(b, l => mover(l, de, para));
export const excluirColuna = <B extends Parte>(b: B, j: number): B => totalDeColunas(b.linhas) < 2 ? b : colunas(b, l => l.filter((_, x) => x !== j));
export const alinharColuna = <B extends Parte>(b: B, j: number, como: Alinhamento): B => ({ ...b, alinhamentos: Array.from({ length: totalDeColunas(b.linhas) }, (_, x) => x === j ? como : b.alinhamentos?.[x] ?? base(b)) });

/** Separa o texto em células, respeitando aspas, com quebra de linha dentro delas. */
function separar(texto: string, separador: string): string[][] {
  const linhas: string[][] = [[]];
  let celula = '', aspas = false;
  const fechar = () => { linhas.at(-1)!.push(celula.trim()); celula = ''; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (aspas) {
      if (c !== '"') celula += c;
      else if (texto[i + 1] === '"') { celula += '"'; i++; }
      else aspas = false;
    } else if (c === '"' && !celula.trim()) { aspas = true; celula = ''; }
    else if (c === separador) fechar();
    else if (c === '\n') { fechar(); linhas.push([]); }
    else celula += c;
  }
  fechar();
  return linhas;
}
/** Células copiadas do Excel (tabulação) ou de um CSV. `null` quando é só um texto comum, que entra na célula. */
export function lerColagem(colado: string): string[][] | null {
  const texto = colado.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (texto.includes('\t')) return completar(separar(texto, '\t'));
  if (!texto.includes('\n')) return null;
  const soDecimais = texto.split('\n').every(l => /^\s*-?\d*(?:,\d+)?\s*$/.test(l));
  if (!soDecimais) for (const separador of [';', ',']) {
    const linhas = separar(texto, separador), n = linhas[0]!.length;
    if (n > 1 && linhas.every(l => l.length === n)) return linhas;
  }
  return separar(texto, '\t');
}
/** Põe as células a partir de (i, j) e cria as linhas e colunas que faltarem. */
export function colarCelulas<B extends Parte>(b: B, i: number, j: number, novas: readonly string[][]): B {
  let r = { ...b, linhas: completar(b.linhas) };
  while (totalDeColunas(r.linhas) < j + totalDeColunas(novas as string[][])) r = inserirColuna(r, totalDeColunas(r.linhas));
  while (r.linhas.length < i + novas.length) r = inserirLinha(r, r.linhas.length);
  return { ...r, linhas: r.linhas.map((l, y) => l.map((c, x) => novas[y - i]?.[x - j] ?? c)) };
}

/** Colunas iguais. O vão de 36 px do protótipo encolhe com muitas colunas ou em folha estreita, para não partir palavras. */
export const gradeDaTabela = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, columnGap: `clamp(8px, (100% - 200px) * 0.18, ${Math.max(8, Math.min(36, 144 / n))}px)` });
