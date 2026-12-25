const claridade = (d: Uint8ClampedArray, i: number) => [0.2126, 0.7152, 0.0722].reduce((total, peso, k) => { const v = d[i + k]! / 255; return total + peso * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
const razao = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/**
 * O contraste de um texto com o que está atrás dele. `nua` é a mesma folha sem as letras: a diferença entre as duas diz onde a letra está.
 * Sobre foto ou duas cores, conta o trecho em que a leitura é pior. `null`: não deu para medir.
 */
export function contrasteDaLetra(pronta: Uint8ClampedArray, nua: Uint8ClampedArray, w: number, h: number, { x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }): number | null {
  const e = Math.max(0, Math.floor(x0)), d = Math.min(w - 1, Math.ceil(x1)), c = Math.max(0, Math.floor(y0)), b = Math.min(h - 1, Math.ceil(y1));
  if (d - e < 3 || b - c < 3) return null;
  const passo = Math.max(1, Math.floor(Math.sqrt(((d - e) * (b - c)) / 40_000))), pontos: { i: number; muda: number }[] = [];
  for (let y = c; y <= b; y += passo) for (let x = e; x <= d; x += passo) {
    const i = (y * w + x) * 4, muda = Math.abs(pronta[i]! - nua[i]!) + Math.abs(pronta[i + 1]! - nua[i + 1]!) + Math.abs(pronta[i + 2]! - nua[i + 2]!);
    if (muda > 6) pontos.push({ i, muda });
  }
  if (pontos.length < 4) return 1;
  // A beira da letra é misturada com o fundo. Os pontos que mais mudaram têm a cor dela de verdade.
  pontos.sort((a, z) => z.muda - a.muda);
  const cheios = pontos.slice(0, Math.max(3, Math.ceil(pontos.length * 0.2))).map(({ i }) => claridade(pronta, i)).sort((a, z) => a - z), letra = cheios[cheios.length >> 1]!;
  const razoes = pontos.map(({ i }) => razao(letra, claridade(nua, i))).sort((a, z) => a - z);
  return razoes[Math.floor(razoes.length * 0.12)]!;
}
