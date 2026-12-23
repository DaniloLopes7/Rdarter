import { rotuloDoCampo } from './elemento';

interface AjusteBase { nome: string; rotulo: string }
export type Ajuste = AjusteBase & (
  | { tipo: 'cor'; padrao: string }
  | { tipo: 'numero'; padrao: number; inteiro: boolean; minimo?: number; maximo?: number }
  | { tipo: 'chave'; padrao: boolean }
  | { tipo: 'lista'; padrao: string; opcoes: string[] }
  | { tipo: 'texto'; padrao: string; longo: boolean }
  /** Nome de uma variável do documento. */
  | { tipo: 'variavel' }
  /** Largura ou altura do bloco, que o app preenche. */
  | { tipo: 'medida' }
);
export interface FuncaoR { nome: string; ajustes: Ajuste[] }

const NOME = '(?:\\p{L}|\\.(?!\\d))[\\p{L}\\d._]*';
interface Comentario { inicio: number; texto: string }
/** Mesmo tamanho do código, com textos e comentários apagados: as chaves e vírgulas que sobram são de verdade. */
function mascarar(r: string) {
  let limpo = '';
  const comentarios: Comentario[] = [];
  const apagar = (fim: number, letra: string) => { limpo += r.slice(limpo.length, fim).replace(/[^\n]/g, letra); };
  while (limpo.length < r.length) {
    const i = limpo.length, c = r[i]!;
    const cru = /^[rR](["'])(-*)([([{])/.exec(r.slice(i, i + 40));
    if (cru && !/[\p{L}\d._]/u.test(r[i - 1] ?? '')) {
      const fecha = { '(': ')', '[': ']', '{': '}' }[cru[3]!]! + cru[2] + cru[1], fim = r.indexOf(fecha, i + cru[0].length);
      apagar(fim < 0 ? r.length : fim + fecha.length, '_');
    } else if (c === '#') {
      const fim = r.indexOf('\n', i), ate = fim < 0 ? r.length : fim;
      comentarios.push({ inicio: i, texto: r.slice(i + 1, ate).trim() });
      apagar(ate, ' ');
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < r.length && r[j] !== c) j += r[j] === '\\' && c !== '`' ? 2 : 1;
      apagar(Math.min(r.length, j + 1), '_');
    } else limpo += c;
  }
  return { limpo, comentarios };
}
const profundidade = (c: string) => ('([{'.includes(c) ? 1 : ')]}'.includes(c) ? -1 : 0);

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '', a: '', b: '', f: '', v: '' };
/** Valor de um texto do R escrito por extenso, ou `null` se `t` não é só um texto. */
function lerTexto(t: string): string | null {
  const cru = /^[rR](["'])(-*)([([{])([\s\S]*)[)\]}]\2\1$/.exec(t);
  if (cru) return cru[4]!;
  const m = /^(?:"((?:[^"\\]|\\[\s\S])*)"|'((?:[^'\\]|\\[\s\S])*)')$/.exec(t);
  if (!m) return null;
  return (m[1] ?? m[2])!.replace(/\\(?:u\{([\da-f]{1,6})\}|u([\da-f]{1,4})|x([\da-f]{1,2})|([\s\S]))/gi, (_, a?: string, b?: string, x?: string, c?: string) => {
    const n = parseInt(a ?? b ?? x ?? '', 16);
    return c !== undefined ? (Object.hasOwn(ESCAPES, c) ? ESCAPES[c]! : c) : n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
}
const numero = (t: string) => Number(t.replace(',', '.'));

function ajusteDe(nome: string, padrao: string | null, comentario: string): Ajuste | null {
  const limites = /\[\s*(-?\d+(?:[.,]\d+)?)\s*(?:a|até|-|–|:)\s*(-?\d+(?:[.,]\d+)?)\s*\]/i.exec(comentario);
  const escrito = comentario.replace(limites?.[0] ?? '', '').replace(/\s+/g, ' ').trim();
  const base = { nome, rotulo: escrito || rotuloDoCampo(nome) };
  if (padrao === null) return { ...base, tipo: nome === 'largura' || nome === 'altura' ? 'medida' : 'variavel' };
  const t = lerTexto(padrao);
  if (t !== null) return /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(t) ? { ...base, tipo: 'cor', padrao: t } : { ...base, tipo: 'texto', padrao: t, longo: t.includes('\n') };
  if (/^(?:TRUE|FALSE|T|F)$/.test(padrao)) return { ...base, tipo: 'chave', padrao: padrao.startsWith('T') };
  if (/^-?\s*(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?L?$/i.test(padrao)) {
    const [a, b] = limites ? [numero(limites[1]!), numero(limites[2]!)] : [];
    const inteiro = padrao.endsWith('L') || nome === 'sorteio';
    return { ...base, tipo: 'numero', padrao: Number(padrao.replace(/L$|\s/g, '')), inteiro, ...(a !== undefined && b !== undefined && a < b && { minimo: a, maximo: b }) };
  }
  const lista = /^c\(([\s\S]*)\)$/.exec(padrao);
  if (lista) {
    const dentro = lista[1]!, { limpo } = mascarar(dentro), opcoes: (string | null)[] = [];
    let inicio = 0;
    for (let i = 0; i <= limpo.length; i++) if (i === limpo.length || limpo[i] === ',') { opcoes.push(lerTexto(dentro.slice(inicio, i).trim())); inicio = i + 1; }
    if (opcoes.length > 1 && opcoes.every((o): o is string => o !== null)) return { ...base, tipo: 'lista', padrao: opcoes[0]!, opcoes: [...new Set(opcoes)] };
  }
  return null;
}

const lidas = new Map<string, FuncaoR | null>();
/** A última função definida no código, com os ajustes que os parâmetros dela pedem. Não roda nada. */
export function lerFuncao(r: string): FuncaoR | null {
  const pronta = lidas.get(r);
  if (pronta !== undefined) return pronta;
  if (lidas.size > 200) lidas.clear();
  const f = analisar(r);
  lidas.set(r, f);
  return f;
}
function analisar(r: string): FuncaoR | null {
  const { limpo, comentarios } = mascarar(r), nivel = new Int32Array(limpo.length + 1);
  for (let i = 0; i < limpo.length; i++) nivel[i + 1] = nivel[i]! + profundidade(limpo[i]!);
  const definicoes = [...limpo.matchAll(new RegExp(`(?<![\\p{L}\\d._$@])(${NOME})\\s*(?:<-|=(?!=))\\s*(?:function\\s*|\\\\)\\(`, 'gu'))].filter((m) => nivel[m.index] === 0);
  const ultima = definicoes.at(-1);
  if (!ultima) return null;
  const abre = ultima.index + ultima[0].length, ajustes: Ajuste[] = [], partes: [number, number][] = [];
  let inicio = abre, fecha = abre;
  for (; fecha < limpo.length && nivel[fecha + 1]! > 0; fecha++) if (limpo[fecha] === ',' && nivel[fecha] === 1) { partes.push([inicio, fecha]); inicio = fecha + 1; }
  if (fecha >= limpo.length) return null;
  partes.push([inicio, fecha]);
  const comecos = partes.map(([a, b]) => a + limpo.slice(a, b).search(/\S|$/));
  partes.forEach(([, fim], i) => {
    const comeco = comecos[i]!, m = new RegExp(`^(${NOME})\\s*(=)?\\s*`, 'u').exec(limpo.slice(comeco, fim));
    if (!m || m[1] === '...') return;
    // Sem os comentários que ficam no meio do valor.
    const valor = m[2] ? limpo.slice(comeco + m[0].length, fim).split('').map((c, k) => (c !== ' ' ? r[comeco + m[0].length + k]! : ' ')).join('').trim() : null;
    const ultimo = comeco + limpo.slice(comeco, fim).trimEnd().length, quebra = r.indexOf('\n', ultimo), linha = quebra < 0 ? r.length : quebra;
    const outroNaLinha = comecos[i + 1] !== undefined && comecos[i + 1]! < linha;
    const comentario = outroNaLinha ? undefined : comentarios.find((c) => c.inicio >= ultimo && c.inicio < linha);
    const a = ajusteDe(m[1]!, valor, comentario?.texto ?? '');
    if (a) ajustes.push(a);
  });
  return { nome: ultima[1]!, ajustes };
}

/** Texto do R por extenso. As quebras viram \n: o valor ocupa sempre uma linha só. */
export const textoEmR = (t: string) =>
  '"' + t.replace(/[\\"\u0000-\u001f\u007f]/g, (c) => (c === '\n' ? '\\n' : c === '\t' ? '\\t' : c === '\0' ? '' : c < ' ' || c === '\u007f' ? '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0') : '\\' + c)) + '"';
