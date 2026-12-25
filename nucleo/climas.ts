import type { Estilo } from './tipos';
import { comLuz, luz, paraLch, razao } from './tom';

/** Um jeito de desenhar tirado dos modelos: letra, cantos, cartões e contraste. A cor vem do documento. */
export interface Clima {
  /** Quando escolher. É o que uma IA lê. */
  para: string;
  titulo: Estilo & { fonte: string }; /** O maior tamanho do título, em px. */ maior: number;
  texto: string; /** Fonte das legendas e etiquetas. */ rotulo: string; caixaAlta?: boolean;
  /** Canto dos cartões, em px. */
  cantos: number;
  cartao: 'cheio' | 'fio' | 'contorno';
  /** O tom do cartão em que ficam os gráficos. */
  grafico: 'escuro' | 'cartao' | 'papel';
  destaque: string;
  /** Luminância e força da cor: do papel, do cartão e da tinta. */
  papel: readonly [number, number]; cartoes: readonly [number, number]; tinta: readonly [number, number];
  /** A foto da capa vai até a borda da folha, em vez de ficar em um cartão. */
  sangra?: boolean;
  /** Imagens que combinam, quando a IA não escolhe. */
  imagens?: readonly string[];
  /** Matiz fixo do papel. Sem ele, o papel leva um toque da cor de destaque. */
  matiz?: number;
}
const apertado = (fonte: string, peso = 500, espacamento = -0.055) => ({ fonte, peso, espacamento, entrelinha: 1 });
export const CLIMAS = {
  impacto: { para: 'proposta, resultado, anúncio: cartões redondos, preto e uma cor viva', titulo: apertado('Inter', 500, -0.06), maior: 170, texto: 'Inter', rotulo: 'Inter', cantos: 24, cartao: 'cheio', grafico: 'escuro', destaque: '#d8f20a', papel: [0.8, 0.004], cartoes: [0.66, 0.006], tinta: [0.005, 0.006] },
  suico: { para: 'relatório, balanço, dado oficial: grade à vista, muito branco, sem cartão', titulo: apertado('Inter', 600, -0.055), maior: 190, texto: 'Inter', rotulo: 'Inter', cantos: 0, cartao: 'fio', grafico: 'papel', destaque: '#e4002b', papel: [1, 0], cartoes: [0.86, 0], tinta: [0.004, 0], sangra: true },
  editorial: { para: 'estudo, história, cultura, turismo: serifa grande, papel quente, foto', titulo: apertado('Newsreader Display', 400, -0.035), maior: 140, texto: 'Source Sans 3', rotulo: 'Source Sans 3', cantos: 0, cartao: 'fio', grafico: 'papel', destaque: '#a3312a', papel: [0.86, 0.016], cartoes: [0.74, 0.024], tinta: [0.012, 0.02], matiz: 80, sangra: true, imagens: ['fachada-vidro', 'escada-caracol', 'costa-terra', 'varandas-onda', 'fachada-curva', 'torre-varandas'] },
  painel: { para: 'indicadores e operação: muitos números, cartões brancos, leitura rápida', titulo: apertado('Hanken Grotesk', 600, -0.045), maior: 92, texto: 'Hanken Grotesk', rotulo: 'Hanken Grotesk', cantos: 18, cartao: 'cheio', grafico: 'cartao', destaque: '#2456d6', papel: [0.82, 0.01], cartoes: [1, 0], tinta: [0.012, 0.03] },
  noturno: { para: 'tecnologia, apresentação em tela: folha escura e um ponto de luz', titulo: apertado('DM Sans', 500, -0.05), maior: 160, texto: 'DM Sans', rotulo: 'DM Sans', cantos: 22, cartao: 'cheio', grafico: 'cartao', destaque: '#5dffa0', papel: [0.0055, 0.018], cartoes: [0.018, 0.022], tinta: [0.88, 0.012] },
  tecnico: { para: 'engenharia, método, especificação: linhas finas e letra de máquina', titulo: apertado('IBM Plex Sans', 500, -0.045), maior: 120, texto: 'IBM Plex Sans', rotulo: 'IBM Plex Mono', cantos: 3, cartao: 'contorno', grafico: 'papel', destaque: '#1a34f0', papel: [0.87, 0.018], cartoes: [0.75, 0.035], tinta: [0.008, 0.05] },
  calmo: { para: 'saúde, educação, pessoas: cor suave, cantos bem redondos', titulo: apertado('DM Sans', 500, -0.05), maior: 140, texto: 'DM Sans', rotulo: 'DM Sans', cantos: 34, cartao: 'cheio', grafico: 'cartao', destaque: '#ff6b57', papel: [0.78, 0.04], cartoes: [0.93, 0.014], tinta: [0.014, 0.045] },
  cartaz: { para: 'evento, campanha, manifesto: letra gigante em maiúsculas, cor cheia', titulo: { fonte: 'Oswald', peso: 700, espacamento: -0.025, entrelinha: 1.08 }, maior: 260, texto: 'Work Sans', rotulo: 'Work Sans', caixaAlta: true, cantos: 0, cartao: 'cheio', grafico: 'escuro', destaque: '#ffc400', papel: [0.86, 0.02], cartoes: [0.7, 0.03], tinta: [0.006, 0.01], sangra: true },
} as const satisfies Record<string, Clima>;
export type NomeDeClima = keyof typeof CLIMAS;
/** Começos de palavra que dizem o assunto. */
const ASSUNTOS: Record<NomeDeClima, RegExp> = {
  calmo: /^(saude|clinic|hospita|escol|alun|educa|ensin|pais$|crianc|psicol|cuidad|idos|vacin|pacient|familia|bem-estar)/,
  tecnico: /^(engenh|metod|especific|manual|norma|peca|maquin|tecnic$|laborat|protocol|ensaio|calibr|obra)/,
  painel: /^(indicador|operac|painel|meta|metas|kpi|seman|mensal|logist|estoque|desempenho)/,
  noturno: /^(softw|aplicativ|app$|tecnolog|inteligencia|startup|sistema|digital|jogo|dados$|nuvem|robo)/,
  editorial: /^(histor|cultur|livro|museu|arte$|artes|memoria|turis|viage|visitant|parque|trilha|naturez|guia|vinho|cafe|estudo)/,
  cartaz: /^(event|campanh|festa|festiv|show|manifest|corrida|feira|torneio|campeonat)/,
  suico: /^(balanc|financ|orcament|auditor|contas|governo|public|pesquis|censo|relator)/,
  impacto: /^(propost|comerci|resultad|venda|lancament|marketing|anunci|client|investi)/,
};
/** O clima que combina com o assunto. Sem pista, o texto ainda escolhe: dois documentos diferentes não saem iguais. */
export function climaDoAssunto(texto: string): NomeDeClima {
  const limpo = texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), palavras = limpo.match(/[a-z-]{3,}/g) ?? [];
  const pontos = (Object.keys(ASSUNTOS) as NomeDeClima[]).map((n) => [n, palavras.filter((p) => ASSUNTOS[n].test(p)).length] as const).sort((a, b) => b[1] - a[1]);
  if (pontos[0]![1]) return pontos[0]![0];
  const livres = ['impacto', 'suico', 'editorial', 'painel'] as const;
  return livres[[...limpo].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % livres.length]!;
}

/** Um fundo e as cores que se leem em cima dele. */
export interface Tom { fundo: string; tinta: string; fraco: string; viva: string; apoio: string; linha: string }
export type NomeDeTom = 'papel' | 'cartao' | 'destaque' | 'escuro';
/** Uma cor entre duas, pela luminância. */
const entre = (a: string, b: string, t: number) => { const [, fa, ha] = paraLch(a), [, fb, hb] = paraLch(b), l = Math.exp(Math.log(luz(a) + 0.05) * (1 - t) + Math.log(luz(b) + 0.05) * t) - 0.05; return comLuz(Math.max(0, l), Math.min(fa, 0.05) * (1 - t) + Math.min(fb, 0.05) * t, fa > fb ? ha : hb); };
function tomSobre(fundo: string, tinta: string, clara: string, viva: string): Tom {
  const f = luz(fundo), branca = razao(1, f) >= 4.5, t = branca ? clara : tinta, letra = razao(luz(t), f) >= 4.55 ? t : branca ? '#ffffff' : '#000000';
  let fraco = letra;
  for (let k = 0.5; k >= 0; k -= 0.03) { const c = entre(letra, fundo, k); if (razao(luz(c), f) >= 5) { fraco = c; break; } }
  // A cor viva some em um fundo parecido com ela: anda até separar. No escuro, uma cor apagada precisa de mais.
  const separa = f < 0.05 ? 5 : 3;
  let v = viva;
  const [, forca, h] = paraLch(viva);
  for (let k = 0; k <= 1 && razao(luz(v), f) < separa; k += 0.05) v = comLuz(Math.exp(Math.log(luz(viva) + 0.05) * (1 - k) + Math.log(luz(letra) + 0.05) * k) - 0.05, forca, h);
  return { fundo, tinta: letra, fraco, viva: razao(luz(v), f) < 2.9 ? letra : v, apoio: entre(fundo, letra, 0.26), linha: entre(fundo, letra, 0.2) };
}
/** Todas as cores de uma página, a partir de uma só. */
export function tonsDaPagina(clima: Clima, cor: string | undefined, folha: Exclude<NomeDeTom, 'cartao'>): Record<NomeDeTom, Tom> {
  const viva = cor ?? clima.destaque, [, forca, h0] = paraLch(viva), h = clima.matiz ?? h0, tinge = clima.matiz !== undefined || forca > 0.03 ? 1 : 0;
  const tinta = comLuz(clima.tinta[0], clima.tinta[1] * tinge, h), papel = clima.papel[0] >= 1 ? '#ffffff' : comLuz(clima.papel[0], clima.papel[1] * tinge, h), cartao = clima.cartoes[0] >= 1 ? '#ffffff' : comLuz(clima.cartoes[0], clima.cartoes[1] * tinge, h);
  const noite = luz(papel) < 0.18, escura = noite ? papel : tinta, clara = noite ? tinta : luz(papel) > 0.9 ? papel : comLuz(0.9, clima.papel[1] * tinge, h), tom = (fundo: string) => tomSobre(fundo, escura, clara, viva);
  // Em um clima noturno, o cartão que contrasta é o claro.
  const contrario = noite ? clara : tinta;
  if (folha === 'papel') return { papel: tom(papel), cartao: tom(cartao), destaque: tom(viva), escuro: tom(contrario) };
  if (folha === 'escuro') { const f = luz(contrario) < 0.18 ? comLuz(0.02, Math.max(0.008, clima.tinta[1]) * tinge, h) : comLuz(0.75, 0.01, h); return { papel: tom(contrario), cartao: tom(f), destaque: tom(viva), escuro: tom(clara) }; }
  return { papel: tom(viva), cartao: tom(noite ? cartao : clara), destaque: tom(noite ? clara : papel), escuro: tom(noite ? papel : tinta) };
}
