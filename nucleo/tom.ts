// ----- Conta de cor: claridade, força e matiz (OKLCH), e a luminância que mede o contraste -----
export type Lch = [l: number, c: number, h: number];
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), curva = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const canais = (hex: string) => { const h = hex.length < 6 ? hex.replace(/[\da-f]/gi, '$&$&') : hex; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
export const luz = (hex: string) => { const [r, g, b] = canais(hex).map(linear) as Lch; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const razao = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export function paraLch(hex: string): Lch {
  const [r, g, b] = canais(hex).map(linear) as Lch;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function deLch([L, C, H]: Lch): number[] {
  const A = C * Math.cos(H * Math.PI / 180), B = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const cabe = (rgb: number[]) => rgb.every((v) => v > -0.0005 && v < 1.0005);
const paraHex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(255 * curva(Math.min(1, Math.max(0, v)))).toString(16).padStart(2, '0')).join('');
/** A cor de um matiz com a luminância pedida. Como o contraste só depende da luminância, quem lia bem continua lendo. */
export function comLuz(luminancia: number, forca: number, h: number): string {
  let a = 0, b = 1, melhor: number[] = [];
  for (let i = 0; i < 24; i++) {
    const L = (a + b) / 2;
    let baixo = 0, alto = forca;
    // Um tom muito claro ou muito escuro não aguenta toda a força: fica a maior que existe na tela.
    if (cabe(deLch([L, forca, h]))) baixo = forca;
    else for (let j = 0; j < 14; j++) { const c = (baixo + alto) / 2; if (cabe(deLch([L, c, h]))) baixo = c; else alto = c; }
    melhor = deLch([L, baixo, h]);
    if (0.2126 * melhor[0]! + 0.7152 * melhor[1]! + 0.0722 * melhor[2]! < luminancia) a = L; else b = L;
  }
  return paraHex(melhor);
}
export const matiz = (hex: string) => paraLch(hex)[2];
/** A distância entre dois matizes, em graus. */
export const volta = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
/** Uma cor escrita em hexadecimal, no meio de um texto. */
export const COR = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3})\b/gi;
export const cheia = (c: string) => (c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c.slice(0, 7)).toLowerCase();
