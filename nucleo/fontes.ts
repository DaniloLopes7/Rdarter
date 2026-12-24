import type { Bloco, FonteDoProjeto, Projeto } from './tipos';
import { todosOsBlocos, usoDoElemento } from './blocos';

export type GeneroDaFonte = 'serifa' | 'sem-serifa' | 'codigo' | 'destaque';
export interface FonteDoApp {
  nome: string;
  genero: GeneroDaFonte;
  /** Começo do nome dos arquivos: `<arquivo>-<peso>-<normal|italic>.woff2`. */
  arquivo: string;
  /** Pacote do @fontsource. Sem ele, os arquivos estão em estilos/fontes. */
  pacote?: string;
  pesos: readonly number[];
  italico: readonly number[];
}
const TODOS = [300, 400, 500, 600, 700], MEDIOS = [400, 500, 600, 700];
const fonte = (nome: string, genero: GeneroDaFonte, pacote: string, pesos: readonly number[] = TODOS, italico: readonly number[] = pesos): FonteDoApp =>
  ({ nome, genero, pacote, arquivo: pacote + '-latin', pesos, italico });
/** O Times New Roman só existe no Windows. O Tinos tem as mesmas medidas e vai junto com o app. */
const TINOS = fonte('Tinos', 'serifa', 'tinos', [400, 700]);
export const FONTES_DO_APP: readonly FonteDoApp[] = [
  { ...TINOS, nome: 'Times New Roman' },
  { nome: 'Newsreader', genero: 'serifa', arquivo: 'newsreader', pesos: [400, 600], italico: [400, 600] },
  { nome: 'Newsreader Display', genero: 'serifa', arquivo: 'newsreader-display', pesos: [300, 400], italico: [300] },
  fonte('Source Serif 4', 'serifa', 'source-serif-4'),
  fonte('Merriweather', 'serifa', 'merriweather'),
  fonte('Lora', 'serifa', 'lora', MEDIOS),
  fonte('EB Garamond', 'serifa', 'eb-garamond', MEDIOS),
  fonte('Crimson Pro', 'serifa', 'crimson-pro'),
  fonte('Libre Baskerville', 'serifa', 'libre-baskerville', MEDIOS),
  fonte('Playfair Display', 'serifa', 'playfair-display', MEDIOS),
  fonte('Inter', 'sem-serifa', 'inter'),
  fonte('Hanken Grotesk', 'sem-serifa', 'hanken-grotesk'),
  fonte('Roboto', 'sem-serifa', 'roboto'),
  fonte('Open Sans', 'sem-serifa', 'open-sans'),
  fonte('Lato', 'sem-serifa', 'lato', [300, 400, 700]),
  fonte('Montserrat', 'sem-serifa', 'montserrat'),
  fonte('Poppins', 'sem-serifa', 'poppins'),
  fonte('Work Sans', 'sem-serifa', 'work-sans'),
  fonte('Nunito', 'sem-serifa', 'nunito'),
  fonte('Raleway', 'sem-serifa', 'raleway'),
  fonte('Source Sans 3', 'sem-serifa', 'source-sans-3'),
  fonte('DM Sans', 'sem-serifa', 'dm-sans'),
  fonte('IBM Plex Sans', 'sem-serifa', 'ibm-plex-sans'),
  fonte('JetBrains Mono', 'codigo', 'jetbrains-mono'),
  fonte('Fira Mono', 'codigo', 'fira-mono', [400, 500, 700], []),
  fonte('IBM Plex Mono', 'codigo', 'ibm-plex-mono'),
  fonte('Source Code Pro', 'codigo', 'source-code-pro'),
  fonte('Oswald', 'destaque', 'oswald', TODOS, []),
  fonte('Bebas Neue', 'destaque', 'bebas-neue', [400], []),
  fonte('Caveat', 'destaque', 'caveat', MEDIOS, []),
];
const DO_APP = new Map(FONTES_DO_APP.map((f) => [f.nome, f]));
export const fonteDoApp = (nome: string) => DO_APP.get(nome);
/** Letras, números, espaço e . _ -. O nome entra no CSS entre aspas. */
export const nomeDeFonteValido = (v: unknown): v is string =>
  typeof v === 'string' && /^[\p{L}\d][\p{L}\p{M}\d ._-]{0,79}$/u.test(v);
export function familiaCss(nome: string) {
  if (nome === 'Times New Roman') return "'Times New Roman', Tinos, serif";
  if (nome === 'Inter') return 'Inter, sans-serif';
  const genero = DO_APP.get(nome)?.genero;
  const reserva = genero === 'codigo' ? 'monospace' : genero === 'serifa' ? 'Tinos, serif' : 'sans-serif';
  return `'${nome}', ${reserva}`;
}
/** Pesos que a fonte tem de verdade. O navegador engrossaria os outros de um jeito feio. */
export function pesosDaFonte(nome: string | undefined, doProjeto: readonly FonteDoProjeto[] = []): number[] {
  const importadas = doProjeto.filter((f) => f.nome === nome);
  if (!importadas.length) return [...(DO_APP.get(nome ?? 'Times New Roman')?.pesos ?? [400, 700])];
  const pesos = importadas.flatMap((f) =>
    f.pesoMaximo ? [100, 200, 300, 400, 500, 600, 700, 800, 900].filter((p) => p >= f.peso && p <= f.pesoMaximo!) : [f.peso],
  );
  return [...new Set(pesos)].sort((a, b) => a - b);
}
/** Falso quando o navegador precisaria engrossar a letra por conta própria: pediram negrito, e a fonte não tem. */
export const fonteTemPeso = (nome: string, peso: number, doProjeto: readonly FonteDoProjeto[] = []) =>
  peso < 600 || pesosDaFonte(nome, doProjeto).some((p) => p >= 600);
/** Fontes escolhidas para um campo só, no elemento ou neste uso. */
export const fontesDoElemento = (b: Bloco) => ((u) => [...Object.values(u?.copia?.fontes ?? {}), ...Object.values(u?.fontes ?? {})])(usoDoElemento(b));
/** Fontes do app que o documento usa, com as três que o próprio estilo do documento pede. */
export function fontesUsadas(p: Projeto): FonteDoApp[] {
  const nomes = new Set(['Times New Roman', 'Inter', 'JetBrains Mono']);
  if (p.pagina.cabecalho?.fonte) nomes.add(p.pagina.cabecalho.fonte);
  let css = '';
  for (const b of todosOsBlocos(p)) {
    if (b.estilo?.fonte) nomes.add(b.estilo.fonte);
    if (b.tipo === 'codigo' && b.aparencia === 'cartao' && !b.caixa) nomes.add('Hanken Grotesk');
    if (b.tipo === 'texto' && b.html.includes('<code')) nomes.add('JetBrains Mono');
    // A função pode pedir a letra no estilo de uma caixa ou receber o nome dela em um ajuste.
    if (b.tipo === 'item') css += b.r + Object.values(b.valores).join();
    for (const n of fontesDoElemento(b)) nomes.add(n);
    const copia = usoDoElemento(b)?.copia;
    if (copia) css += copia.css + copia.html;
  }
  return FONTES_DO_APP.filter((f) => nomes.has(f.nome) || css.includes(f.nome));
}
/** O mesmo nome serve para as variações de uma família: normal, itálico e cada peso. */
export function juntarFonte(p: Projeto, f: FonteDoProjeto): Projeto {
  const outras = (p.fontes ?? []).filter((x) => x.arquivo !== f.arquivo);
  return { ...p, fontes: [...outras, f] };
}
export const nomesImportados = (p: Pick<Projeto, 'fontes'>) => [...new Set((p.fontes ?? []).map((f) => f.nome))];
