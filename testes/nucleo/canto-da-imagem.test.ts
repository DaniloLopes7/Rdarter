import { expect, it } from 'vitest';
import { projetoParaHtml } from '../../nucleo/json-para-qmd';
import type { BlocoImagem } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { caixa, projeto } from './base';

const livre = (cantos?: unknown) => projeto({ tipo: 'imagem', id: 'i', arquivo: 'imagens/a.jpg', moldura: { ...caixa(), alturaAutomatica: false }, ...(cantos !== undefined && { cantos }) } as BlocoImagem);
const emFluxo = (cantos?: number) => { const p = livre(cantos); p.secoes[0]!.modo = 'fluxo'; delete p.secoes[0]!.blocos[0]!.moldura; return p; };
const html = (p: ReturnType<typeof livre>) => projetoParaHtml(p, {}, {}, (x) => x);

it('o canto da imagem vai de 0 a 60', () => {
  for (const n of [undefined, 0, 14, 60]) expect(validarProjeto(livre(n)).ok, String(n)).toBe(true);
  for (const n of [-1, 61, '14']) expect(validarProjeto(livre(n)).ok, String(n)).toBe(false);
});
it('sem o campo, a imagem sai como sempre saiu', () => {
  expect(html(livre())).not.toContain('border-radius');
  expect(html(emFluxo())).not.toContain('border-radius');
});
it('com o campo, a moldura e a imagem seguem a medida, até no canto reto', () => {
  for (const n of [0, 22]) {
    expect(html(livre(n)).match(new RegExp(`border-radius: ${n}px`, 'g'))).toHaveLength(3);
    expect(html(livre(n))).toMatch(new RegExp(`<img [^>]*border-radius: ${n}px`));
    expect(html(emFluxo(n))).toMatch(new RegExp(`<img [^>]*border-radius: ${n}px`));
  }
});
