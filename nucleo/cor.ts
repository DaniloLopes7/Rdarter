import type { NomeDeTema, Projeto } from './tipos';
import { todosOsBlocos, usoDoElemento } from './blocos';
export type Hsva = { h: number; s: number; v: number; a: number };
export type Gradiente = {
  tipo: 'linear' | 'radial' | 'conico';
  angulo: number;
  origem: string;
  paradas: { cor: Hsva; posicao: number }[];
};
export const TEMAS: Record<NomeDeTema, { fundo: string; texto: string }> = {
  branco: { fundo: '#ffffff', texto: '#17181a' },
  azul: { fundo: '#e8f1fc', texto: '#1d5f9e' },
  verde: { fundo: '#e0f8e4', texto: '#1c6b2c' },
  amarelo: { fundo: '#fbf2c4', texto: '#775a00' },
};
export const CORES_SUGERIDAS = [
  ['Branco', '#ffffff'],
  ['Cinza claro', '#f3f5f7'],
  ['Grafite', '#17181a'],
  ['Azul', '#1d5f9e'],
  ['Petróleo', '#0f6b72'],
  ['Verde', '#1c6b2c'],
  ['Âmbar', '#b45309'],
  ['Vermelho', '#b3232b'],
].map(([nome, valor]) => ({ nome: nome!, valor: valor! }));
export const GRADIENTES_PRONTOS = [
  ['Oceano', 'linear-gradient(135deg, #0f4c81 0%, #12757a 100%)'],
  ['Grafite', 'linear-gradient(135deg, #17181a 0%, #4a5260 100%)'],
  ['Floresta', 'linear-gradient(135deg, #123f2b 0%, #2f7d4f 100%)'],
  ['Brasa', 'linear-gradient(135deg, #7f1d2d 0%, #c8472f 100%)'],
  ['Ameixa', 'linear-gradient(135deg, #3a1f4d 0%, #9c3f66 100%)'],
  ['Névoa', 'linear-gradient(180deg, #ffffff 0%, #dde5ee 100%)'],
  ['Manhã', 'linear-gradient(135deg, #dcecff 0%, #f3f0ff 50%, #ffeedd 100%)'],
  ['Areia', 'linear-gradient(135deg, #fff3e0 0%, #f3cfa4 100%)'],
].map(([nome, valor]) => ({ nome: nome!, valor: valor! }));
type RGB = [number, number, number];
export function hsvParaRgb({ h, s, v }: Hsva): RGB {
  function canal(n: number) {
    const k = (n + h / 60) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))));
  }
  return [canal(5), canal(3), canal(1)];
}
export function rgbParaHsv(rgb: readonly number[], a?: number): Hsva;
export function rgbParaHsv(r: number, g: number, b: number, a?: number): Hsva;
export function rgbParaHsv(r: number | readonly number[], g?: number, b?: number, a = 1): Hsva {
  if (typeof r !== 'number') return rgbParaHsv(r[0]!, r[1]!, r[2]!, g);
  const verde = g!,
    azul = b!,
    v = Math.max(r, verde, azul),
    d = v - Math.min(r, verde, azul);
  const h = !d
    ? 0
    : v === r
      ? ((verde - azul) / d + 6) % 6
      : v === verde
        ? (azul - r) / d + 2
        : (r - verde) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v: v / 255, a };
}
export const corParaHex = (c: Hsva) =>
  '#' +
  hsvParaRgb(c)
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
export const corParaCss = (c: Hsva) =>
  c.a >= 0.995 ? corParaHex(c) : 'rgba(' + hsvParaRgb(c).join(', ') + ', ' + +c.a.toFixed(2) + ')';
/** Nomes de cor do CSS, cada um seguido do valor em hexadecimal. */
const NOMES_DE_COR = new Map(
  [...(
    'aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc ' +
    'bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a ' +
    'burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 ' +
    'cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b ' +
    'darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b ' +
    'darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 ' +
    'darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f ' +
    'darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 ' +
    'dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 ' +
    'fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 ' +
    'green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c ' +
    'indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 ' +
    'lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 ' +
    'lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a ' +
    'lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 ' +
    'lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff ' +
    'maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db ' +
    'mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc ' +
    'mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 ' +
    'navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 ' +
    'orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee ' +
    'palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd ' +
    'powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 ' +
    'saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d ' +
    'silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa ' +
    'springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 ' +
    'transparent 0000 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 ' +
    'yellow ffff00 yellowgreen 9acd32'
  ).matchAll(/([a-z]+) (\w+)/g)].map((m) => [m[1]!, '#' + m[2]!] as const),
);
const VOLTA = { deg: 360, grad: 400, rad: 2 * Math.PI, turn: 1 };
function lerHsl(t: string): Hsva | null {
  const m = t.match(
    /^hsla?\(\s*([+-]?\d*\.?\d+)(deg|grad|rad|turn)?(?:\s*,\s*|\s+)(\d*\.?\d+)%(?:\s*,\s*|\s+)(\d*\.?\d+)%(?:\s*[,/]\s*(\d*\.?\d+)(%?))?\s*\)$/,
  );
  if (!m) return null;
  const giro = (Number(m[1]) / VOLTA[(m[2] ?? 'deg') as keyof typeof VOLTA]) * 360;
  const s = Math.min(1, Number(m[3]) / 100),
    l = Math.min(1, Number(m[4]) / 100);
  const v = l + s * Math.min(l, 1 - l);
  const a = m[5] ? Math.min(1, Number(m[5]) / (m[6] ? 100 : 1)) : 1;
  return { h: ((giro % 360) + 360) % 360, s: v ? 2 * (1 - l / v) : 0, v, a };
}
export function lerCor(t: string): Hsva | null {
  t = t.trim().toLowerCase();
  t = NOMES_DE_COR.get(t) ?? t;
  if (t.startsWith('hsl')) return lerHsl(t);
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(t)) {
    const valor = t.length <= 5 ? t.slice(1).replace(/./g, '$&$&') : t.slice(1);
    const canais = valor.match(/../g)!.map((q) => parseInt(q, 16));
    return rgbParaHsv(canais, (canais[3] ?? 255) / 255);
  }
  const canais = t
    .match(/^rgba?\((.+)\)$/)?.[1]
    ?.trim()
    .split(/\s*,\s*|\s*\/\s*|\s+/);
  if (!canais || canais.length < 3 || canais.length > 4 || canais.some((q) => !/^(?:\d*\.?\d+)%?$/.test(q)))
    return null;
  const valores = canais.map((q, i) =>
    q.endsWith('%') ? (parseFloat(q) / 100) * (i === 3 ? 1 : 255) : Number(q),
  );
  return valores.some((n, i) => n > (i === 3 ? 1 : 255)) ? null : rgbParaHsv(valores, valores[3]);
}
const lados: Record<string, number> = {
  'to top': 0,
  'to right': 90,
  'to bottom': 180,
  'to left': 270,
  'to top right': 45,
  'to right top': 45,
  'to bottom right': 135,
  'to right bottom': 135,
  'to bottom left': 225,
  'to left bottom': 225,
  'to top left': 315,
  'to left top': 315,
};
export function lerGradiente(t: string): Gradiente | null {
  const m = t
    .trim()
    .toLowerCase()
    .match(/^(linear|radial|conic)-gradient\(([\s\S]*)\)$/);
  if (!m) return null;
  const tipo = m[1] === 'conic' ? 'conico' : m[1] === 'radial' ? 'radial' : 'linear';
  const partes = m[2]!.split(/,(?![^()]*\))/).map((s) => s.trim());
  const inicio = partes[0]!;
  let angulo = tipo === 'conico' ? 0 : 180,
    origem = 'center';
  if (
    Object.hasOwn(lados, inicio) ||
    /^(?:from )?-?[\d.]+deg(?: at .+)?$|^(?:circle|ellipse|at)\b/.test(inicio)
  ) {
    partes.shift();
    const graus = inicio.match(/(-?\d*\.?\d+)deg/);
    angulo = graus ? ((Number(graus[1]) % 360) + 360) % 360 : (lados[inicio] ?? angulo);
    origem = inicio.match(/\bat\s+(.+)/)?.[1] ?? origem;
  }
  if (partes.length < 2 || partes.length > 8) return null;
  const paradas: Gradiente['paradas'] = [];
  let anterior = 0;
  for (const [i, parte] of partes.entries()) {
    const pos = parte.match(/\s+(-?\d*\.?\d+)%$/);
    const cor = lerCor(parte.slice(0, pos?.index));
    if (!cor) return null;
    const posicao = pos ? Math.max(0, Math.min(1, Number(pos[1]) / 100)) : Number(i === partes.length - 1);
    paradas.push({ cor, posicao });
    if (pos || i === partes.length - 1) {
      const de = paradas[anterior]!.posicao;
      for (let j = anterior + 1; j < i; j++)
        paradas[j]!.posicao = de + ((posicao - de) * (j - anterior)) / (i - anterior);
      anterior = i;
    }
  }
  return { tipo, angulo, origem, paradas };
}
const ordenadas = (g: Gradiente) => [...g.paradas].sort((a, b) => a.posicao - b.posicao);
export function gradienteParaCss(g: Gradiente) {
  const lista = ordenadas(g)
    .map((p) => corParaCss(p.cor) + ' ' + Math.round(p.posicao * 100) + '%')
    .join(', ');
  const angulo = Math.round(g.angulo) + 'deg';
  const inicio =
    g.tipo === 'radial'
      ? 'radial-gradient(circle at ' + g.origem
      : g.tipo === 'linear'
        ? 'linear-gradient(' + angulo
        : 'conic-gradient(from ' + angulo + (g.origem === 'center' ? '' : ' at ' + g.origem);
  return inicio + ', ' + lista + ')';
}
export function corNaPosicao(g: Gradiente, p: number) {
  const lista = ordenadas(g),
    i = lista.findIndex((q) => q.posicao >= p);
  if (i <= 0) return lista.at(i)!.cor;
  const a = lista[i - 1]!,
    b = lista[i]!,
    t = (p - a.posicao) / (b.posicao - a.posicao || 1),
    fim = hsvParaRgb(b.cor);
  return rgbParaHsv(
    hsvParaRgb(a.cor).map((n, k) => n + (fim[k]! - n) * t),
    a.cor.a + (b.cor.a - a.cor.a) * t,
  );
}
export const gradienteAPartirDe = (c: Hsva): Gradiente => ({
  tipo: 'linear',
  angulo: 135,
  origem: 'center',
  paradas: [
    { cor: c, posicao: 0 },
    {
      cor:
        c.s < 0.08
          ? {
              ...c,
              h: 212,
              s: Math.min(1, c.s + (c.v > 0.5 ? 0.12 : 0.25)),
              v: c.v > 0.5 ? c.v - 0.12 : c.v + 0.28,
            }
          : {
              ...c,
              h: (c.h + ((c.h > 170 && c.h < 290) || (c.h > 35 && c.h < 75) ? -24 : 24) + 360) % 360,
              s: Math.min(1, c.s * 0.85),
              v: c.v > 0.6 ? c.v - 0.2 : c.v + 0.06,
            },
      posicao: 1,
    },
  ],
});
function luminancia(c: Hsva) {
  return hsvParaRgb(c).reduce((total, n, i) => {
    const v = (n / 255) * c.a + 1 - c.a;
    return total + [0.2126, 0.7152, 0.0722][i]! * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
}
export function contraste(texto: string, fundo: string) {
  const a = luminancia(lerCor(texto) ?? lerCor('#17181a')!);
  const cores = lerGradiente(fundo)?.paradas.map((p) => p.cor) ?? [lerCor(fundo) ?? lerCor('#fff')!];
  return Math.min(
    ...cores.map((c) => {
      const b = luminancia(c);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }),
  );
}
export const textoLegivel = (fundo: string) =>
  contraste('#fff', fundo) > contraste('#17181a', fundo) ? ('#ffffff' as const) : ('#17181a' as const);
export const leitura = (razao: number) =>
  razao >= 4.5 ? ('boa' as const) : razao >= 3 ? ('grande' as const) : ('dificil' as const);
export function coresUsadas(p: Projeto) {
  const cores = new Set<string>();
  for (const b of todosOsBlocos(p)) {
    for (const valor of [b.estilo?.fundo, b.estilo?.cor, usoDoElemento(b)?.copia?.css]) {
      for (const t of valor?.match(/#[\da-f]{3,8}\b|(?:rgb|hsl)a?\([^)]+\)/gi) ?? []) {
        const c = lerCor(t);
        if (c) cores.add(corParaHex(c));
        if (cores.size === 8) return [...cores];
      }
    }
  }
  return [...cores];
}
