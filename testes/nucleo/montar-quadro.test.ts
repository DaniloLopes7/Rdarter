import { expect, it } from 'vitest';
import { lerPropriedade } from '../../nucleo/elemento';
import { montarQuadro } from '../../nucleo/montar-quadro';
import { lerQuadro, marcaDaPeca } from '../../nucleo/quadro';

it('monta um quadro com as peças no lugar, os exemplos certos em peças repetidas e as opções', () => {
  const d = montarQuadro({ largura: 600, altura: 300, fundo: '#ffffff', pecas: [
    { peca: 'Indicador', x: 24, y: 20, exemplo: { rotulo: 'Vendas', valor: '10' } },
    { peca: 'Indicador', x: 224, y: 20, exemplo: { rotulo: 'Custos', valor: '7' }, estilo: { background: '#e8f0fc' } },
    { peca: 'tabela', x: 24, y: 160, largura: 500, exemplo: { tabela: 'A\tB\n1\t2' }, opcoes: ['total', 'listras'] },
  ] });
  expect(lerQuadro(d.html, d.css)).toMatchObject({ largura: 600, altura: 300, pecas: [{ classe: 'indicador' }, { classe: 'indicador-2' }, { classe: 'tabela' }] });
  expect(d.exemplo).toMatchObject({ rotulo: 'Vendas', valor: '10', rotulo_2: 'Custos', valor_2: '7', tabela: 'A\tB\n1\t2' });
  expect(['data-total', 'data-listras', 'data-sem-cabecalho'].map(m => marcaDaPeca(d.html, 'tabela', m))).toEqual([true, true, false]);
  expect(lerPropriedade(d.css, 'width', '.tabela')).toBe('500px');
  expect(lerPropriedade(d.css, 'margin', '.tabela')).toBe('160px 0 20px 24px');
  expect([lerPropriedade(d.css, 'background', '.indicador-2'), lerPropriedade(d.css, 'background', '.quadro')]).toEqual(['#e8f0fc', '#ffffff']);
});
it('diz o que existe quando o nome está errado', () => {
  expect(() => montarQuadro({ pecas: [{ peca: 'Pizza', x: 0, y: 0 }] })).toThrow(/Não há peça Pizza\. As peças são: Título/);
  expect(() => montarQuadro({ pecas: [{ peca: 'Título', x: 0, y: 0, exemplo: { nome: 'a' } }] })).toThrow('não tem o campo nome. Ela tem: titulo.');
  expect(() => montarQuadro({ pecas: [{ peca: 'Tabela', x: 0, y: 0, opcoes: ['rosa'] }] })).toThrow('sem-cabecalho, total, listras');
});
