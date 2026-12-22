import { it, expect } from 'vitest';
import * as s from '../../nucleo/secoes';
import { projeto, codigo, pagina, caixa } from './base';
const p = projeto(codigo('a', 100), codigo('b', 10));
it('mantém a execução e divide folhas', () => {
  const f = s.paraFluxo(p, 's1').projeto;
  expect(f.secoes[0]!.blocos.map((b) => [b.id, b.largura, b.moldura])).toEqual([
    ['a', 'meia', undefined],
    ['b', 'meia', undefined],
  ]);
  expect(s.paraLivre(f, 's1', { a: caixa(), b: caixa(18, 275) }).secoes).toHaveLength(2);
  expect(s.juntarComAnterior(s.quebrarPagina(f, 'a', 's1', 's2'), 's2')).toEqual(f);
});
it('A4 A5 A4', () => {
  const volta = s.trocarPapel(s.trocarPapel(p, { ...pagina, tamanho: 'A5' }), pagina);
  expect(Math.abs(volta.secoes[0]!.blocos[0]!.moldura!.y - 113)).toBeLessThanOrEqual(0.2);
});
it('duplica a 5 mm e leva para fluxo sem resíduo de posição', () => {
  const copia = s.duplicarBloco(p, 'a', 'c');
  expect(copia.secoes[0]?.blocos[1]?.moldura).toMatchObject({ x: 105, y: 118 });
  const movido = s.levarParaFluxo(copia, 'c', 's2');
  expect(movido.secoes[1]?.blocos[0]).toEqual({ id: 'c', tipo: 'codigo', r: '1 + 1' });
  expect(movido.secoes[0]).toEqual(p.secoes[0]);
});
it('retira formas e corrige texto claro', () => {
  const r = s.paraFluxo(
    projeto(
      { id: 'f', tipo: 'forma', forma: 'oval', moldura: caixa() },
      { tipo: 'texto', id: 'a', moldura: caixa(), html: 'A', estilo: { cor: '#fff' } },
    ),
    's1',
  );
  expect(r.formasRemovidas).toBe(1);
  expect(r.projeto.secoes[0]?.blocos[0]?.estilo?.cor).toBeUndefined();
});
