import { it, expect } from 'vitest';
import * as c from '../../nucleo/cor';
it('interpreta alfa e interpola paradas', () => {
  expect(c.lerCor('#12345')).toBeNull();
  expect(c.corParaCss(c.lerCor('#fff8')!)).toBe('rgba(255, 255, 255, 0.53)');
  const g = c.lerGradiente('linear-gradient(to right, #000, rgb(255,255,255))')!;
  expect(g.angulo).toBe(90);
  expect(c.corParaHex(c.corNaPosicao(g, 0.5))).toBe('#808080');
  expect(c.contraste('white', c.gradienteParaCss(g))).toBe(1);
});
it('oito gradientes legíveis', () => {
  expect(c.GRADIENTES_PRONTOS).toHaveLength(8);
  for (const { valor } of c.GRADIENTES_PRONTOS) {
    expect(c.gradienteParaCss(c.lerGradiente(valor)!)).toBe(valor);
    expect(c.leitura(c.contraste(c.textoLegivel(valor), valor))).toBe('boa');
  }
});
it('mantém ângulo, origem e paradas implícitas em gradientes', () => {
  for (const css of [
    'radial-gradient(circle at top left, #000, #fff, #111)',
    'conic-gradient(from -90deg, #000, #fff, #111)',
  ]) {
    const g = c.lerGradiente(css)!;
    expect(g.paradas[1]?.posicao).toBe(0.5);
    expect(c.lerGradiente(c.gradienteParaCss(g))).toEqual(g);
  }
  expect(c.lerGradiente('linear-gradient(invalido, #fff, #000)')).toBeNull();
  expect(c.lerCor('rgb(2, 3, )')).toBeNull();
  expect(c.contraste('black', 'white')).toBe(21);
});
it('lê nome de cor e hsl() como o navegador', () => {
  const hex = (t: string) => { const l = c.lerCor(t); return l && c.corParaCss(l); };
  expect(['Red', 'rebeccapurple', 'cornflowerblue', 'grey', 'darkslategrey', 'transparent'].map(hex)).toEqual(
    ['#ff0000', '#663399', '#6495ed', '#808080', '#2f4f4f', 'rgba(0, 0, 0, 0)']);
  expect(['hsl(210, 50%, 40%)', 'hsl(210deg 50% 40% / 50%)', 'hsla(-150, 50%, 40%, .5)', 'hsl(0.5turn,100%, 50%)', 'hsl(0 0% 100%)', 'hsl(0 120% 50%)'].map(hex)).toEqual(
    ['#336699', 'rgba(51, 102, 153, 0.5)', 'rgba(51, 102, 153, 0.5)', '#00ffff', '#ffffff', '#ff0000']);
  for (const ruim of ['vermelho', 'constructor', 'hsl(210, 50, 40)', 'hsl(210 50%)', 'hsl(a, 1%, 1%)', '']) expect(c.lerCor(ruim)).toBeNull();
});
it('gradiente cônico guarda ângulo e origem', () => {
  const css = 'conic-gradient(from 90deg at 20% 30%, red, hsl(120, 100%, 25%) 40%, blue)';
  const g = c.lerGradiente(css)!;
  expect(g).toMatchObject({ tipo: 'conico', angulo: 90, origem: '20% 30%' });
  expect(c.gradienteParaCss(g)).toBe('conic-gradient(from 90deg at 20% 30%, #ff0000 0%, #008000 40%, #0000ff 100%)');
  expect(c.lerGradiente('conic-gradient(at top left, #000, #fff)')).toMatchObject({ angulo: 0, origem: 'top left' });
  expect(c.gradienteParaCss(c.lerGradiente('conic-gradient(#000, #fff)')!)).toBe('conic-gradient(from 0deg, #000000 0%, #ffffff 100%)');
});
