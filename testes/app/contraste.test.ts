import { expect, it } from 'vitest';
import { contrasteDaLetra } from '../../app/contraste';

type Cor = readonly [number, number, number];
const PRETO: Cor = [0, 0, 0], BRANCO: Cor = [255, 255, 255], CINZA: Cor = [150, 150, 150];
const W = 60, H = 30;
/** Uma folha de 60 por 30 pontos, com a cor de cada ponto. */
const folha = (cor: (x: number, y: number) => Cor) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set([...cor(x, y), 255], (y * W + x) * 4); return d; };
/** Letras: riscos verticais de 3 pontos, de `topo` até 25. */
const comLetras = (fundo: (x: number, y: number) => Cor, letra: Cor, topo: number) => folha((x, y) => (x > 5 && x < 55 && x % 6 < 3 && y >= topo && y < 25 ? letra : fundo(x, y)));
const area = { x0: 5, y0: 8, x1: 55, y1: 26 };

it('letra mais alta que a caixa não é comparada com ela mesma', () => {
  const fundo = () => PRETO;
  expect(contrasteDaLetra(comLetras(fundo, BRANCO, 2), folha(fundo), W, H, area)).toBeGreaterThan(20);
});
it('sobre duas cores, vale o lado em que a letra some', () => {
  const fundo = (x: number) => (x < 40 ? PRETO : CINZA);
  expect(contrasteDaLetra(comLetras(fundo, BRANCO, 10), folha(fundo), W, H, area)).toBeLessThan(3.2);
});
it('uma cor que está na caixa, mas não atrás da letra, não conta', () => {
  const fundo = (_: number, y: number) => (y >= 25 ? BRANCO : PRETO);
  expect(contrasteDaLetra(comLetras(fundo, BRANCO, 10), folha(fundo), W, H, area)).toBeGreaterThan(20);
});
it('letra da cor do fundo dá 1, e área pequena demais não dá para medir', () => {
  const fundo = () => BRANCO;
  expect(contrasteDaLetra(comLetras(fundo, BRANCO, 10), folha(fundo), W, H, area)).toBe(1);
  expect(contrasteDaLetra(folha(fundo), folha(fundo), W, H, { x0: 5, y0: 5, x1: 6, y1: 6 })).toBeNull();
});
