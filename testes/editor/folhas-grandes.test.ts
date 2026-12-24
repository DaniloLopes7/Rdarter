import { expect, it } from 'vitest';
import { linhasDaPagina } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { alturaDaFolha, alturaDasLinhas } from '../../editor/folhas/altura-estimada';

const texto = (id: string, html = '<p>a</p>', largura?: 'meia'): Bloco => ({ tipo: 'texto', id, html, ...(largura && { largura }) });
const ids = (l: Bloco[][]) => l.map(x => x.map(b => b.id).join('+'));

it('dois blocos de meia página seguidos dividem a linha, e um sozinho não puxa o seguinte', () => {
  expect(ids(linhasDaPagina([]))).toEqual([]);
  expect(ids(linhasDaPagina([texto('a'), texto('b', '', 'meia'), texto('c', '', 'meia'), texto('d', '', 'meia'), texto('e')]))).toEqual(['a', 'b+c', 'd', 'e']);
  expect(ids(linhasDaPagina([texto('b', '', 'meia'), texto('c', '', 'meia'), texto('d', '', 'meia'), texto('e', '', 'meia')]))).toEqual(['b+c', 'd+e']);
});
it('a altura estimada nunca é menor que a folha e cresce com o texto e o código', () => {
  expect(alturaDaFolha([])).toBe(800);
  const curto = alturaDasLinhas([[texto('a')]]), longo = alturaDasLinhas([[texto('a', `<p>${'palavra '.repeat(200)}</p>`)]]);
  expect(longo).toBeGreaterThan(curto * 5);
  const codigo = (linhas: number): Bloco => ({ tipo: 'codigo', id: 'c', r: Array(linhas).fill('1').join('\n') });
  expect(alturaDasLinhas([[codigo(50)]])).toBeGreaterThan(alturaDasLinhas([[codigo(2)]]) + 900);
  // Na mesma linha vale o mais alto, e não a soma.
  expect(alturaDasLinhas([[texto('a'), codigo(9)]])).toBe(alturaDasLinhas([[codigo(9)]]));
});
