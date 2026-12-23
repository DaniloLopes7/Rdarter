import { it, expect } from 'vitest';
import * as l from '../../nucleo/livre';
import { projeto, codigo, pagina, caixa } from './base';
const p = projeto(codigo('a', 0), codigo('b', 10), codigo('c', 100));
it('encaixa à margem e à grade', () => {
  const alvos = l.alvos(p.secoes[0]!, pagina, ['a', 'b', 'c'], {});
  expect(l.encaixar(caixa(), 1, 1, alvos, 2, true)).toMatchObject({ dx: 0, dy: 2 });
  expect(
    l.redimensionar(caixa(), { x: 1, y: 1 }, 15, 0, { centro: true, proporcao: true, minimo: 5 }),
  ).toMatchObject({ largura: 60, altura: 50, x: 3, y: 100.5 });
});
it('alinha à margem e distribui espaços', () => {
  expect(l.alinhar(p, 's1', ['a'], 'esquerda', {}).secoes[0]!.blocos[0]!.moldura?.x).toBe(18);
  expect(l.distribuir(p, 's1', ['a', 'b', 'c'], 'x', {}).secoes[0]!.blocos[1]!.moldura?.x).toBe(50);
});
it('avisa de corte e rodapé, permite sangria', () => {
  expect(
    l
      .avisosDeCorte(
        projeto(codigo('a'), codigo('b', 0, 260), {
          id: 'c',
          tipo: 'forma',
          forma: 'oval',
          moldura: caixa(-10),
        }),
        { a: 26 },
      )
      .map((a) => a.tipo),
  ).toEqual(['nao-cabe', 'fora']);
});
it('move um grupo como uma unidade e mantém a ordem ao mudar camada', () => {
  const grupo = l.agrupar(p, ['a', 'b'], 'g');
  const alinhado = l.alinhar(grupo, 's1', ['a', 'b'], 'esquerda', {});
  expect(alinhado.secoes[0]!.blocos.map((b) => b.moldura?.x)).toEqual([18, 28, 100]);
  expect(l.mudarCamada(grupo, ['a', 'b'], 'frente').secoes[0]!.blocos.map((b) => b.camada)).toEqual([
    1,
    2,
    undefined,
  ]);
  expect(l.desagrupar(grupo, ['b', 'a'])).toEqual(p);
  expect(l.rodarDepois(p, 'a').secoes[0]!.blocos.map((b) => b.id)).toEqual(['b', 'a', 'c']);
  expect(l.rodarAntes(l.rodarDepois(p, 'a'), 'a')).toEqual(p);
});
it('move e restaura vinte vezes sem acumular arredondamento', () => {
  const original = structuredClone(p);
  let atual = p;
  for (let i = 0; i < 20; i++) {
    const depois = l.alinhar(atual, 's1', ['a'], 'centro', {});
    expect(depois.secoes[0]!.blocos[0]?.moldura?.x).toBe(90);
    expect(atual).toEqual(original);
    atual = l.alinhar(depois, 's1', ['a', 'b', 'c'], 'topo', {});
    expect(atual).toEqual(depois);
    atual = p;
  }
});
it('rodapé todo desligado no documento não ocupa a faixa de baixo', () => {
  const nada = { numero: false, titulo: false, data: false }, secao = { id: 's', modo: 'livre' as const, blocos: [] };
  expect(l.areaLivre({ ...pagina, rodape: nada }, secao).altura).toBe(l.dimensoes(pagina).altura);
  expect(l.areaLivre({ ...pagina, rodape: { ...nada, numero: true } }, secao).altura).toBe(l.dimensoes(pagina).altura - pagina.margemVertical);
  expect(l.areaLivre({ ...pagina, rodape: { ...nada, numero: true } }, { ...secao, rodape: false }).altura).toBe(l.dimensoes(pagina).altura);
});
