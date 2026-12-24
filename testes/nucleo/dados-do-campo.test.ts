// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarLimpador, preencher, rotuloDoCampo } from '../../nucleo/elemento';
import { escreverTabela, lerTabela, numeroDe, tiposDosCampos } from '../../nucleo/dados-do-campo';

const p = (html: string, x: string) => preencher(html, { x });
describe('tabela', () => {
  it('a primeira linha é o cabeçalho e as colunas de números ficam marcadas', () => {
    expect(p('<table class="t" data-tabela="{{x}}"></table>', 'Mês\tVendas\nJan\tR$ 1.200,50\nFev\t-3%')).toBe(
      '<table class="t" data-tabela><thead><tr><th>Mês</th><th data-numero>Vendas</th></tr></thead><tbody><tr><td>Jan</td><td data-numero>R$ 1.200,50</td></tr><tr><td>Fev</td><td data-numero>-3%</td></tr></tbody></table>');
  });
  it('sem cabeçalho e com total', () => {
    expect(p('<table data-tabela="{{x}}" data-sem-cabecalho data-total></table>', 'a\nb')).toContain('><tbody><tr><td>a</td></tr></tbody><tfoot><tr><td>b</td></tr></tfoot></table>');
  });
  it('linha curta ganha células vazias, e o conteúdo é sempre escapado', () => {
    const h = p('<table data-tabela="{{x}}"></table>', 'A\tB\n<img src=x onerror=1>\n{{y}}\t"');
    expect(h).toContain('<td>&#60;img src=x onerror=1&#62;</td><td></td>');
    expect(h).toContain('{&#123;y}}');
    expect(h).not.toContain('<img');
  });
  it('lê o que o Excel copia, com aspas em volta de quebra de linha', () => {
    expect(lerTabela('a\tb\r\n"linha 1\nlinha ""2"""\t3\r\n')).toEqual([['a', 'b'], ['linha 1 linha "2"', '3']]);
    expect(lerTabela(escreverTabela([['a', 'b\tc'], ['"d', '']]))).toEqual([['a', 'b c'], ['"d', '']]);
    expect(lerTabela('')).toEqual([['']]);
  });
});
it('lista: um item por linha, com destaque e marcação', () => {
  expect(p('<ol data-lista="{{x}}"><li>antigo</li></ol>', 'Jan | Coleta <b>\n\n[x] Feito\n[ ] A fazer\nsó texto')).toBe(
    '<ol data-lista><li><strong>Jan</strong><span>Coleta &#60;b&#62;</span></li><li data-feito="sim"><span>Feito</span></li><li data-feito="nao"><span>A fazer</span></li><li><span>só texto</span></li></ol>');
});
it('barras: o maior valor ocupa a largura toda', () => {
  const h = p('<div data-barras="{{x}}"></div>', 'Jan | 1.000\nFev | 250\nMar | nada');
  expect([...h.matchAll(/width: ([\d.]+)%/g)].map(m => m[1])).toEqual(['100', '25', '0']);
  expect(h).toContain('<span class="nome">Jan</span>'); expect(h).toContain('<b>1.000</b>');
  // Colado de duas colunas do Excel.
  expect(p('<div data-barras="{{x}}"></div>', 'Jan\t10')).toContain('<b>10</b>');
});
it('porcentagem vira largura, sem passar de 100 nem aceitar outra coisa', () => {
  const l = (x: string) => /style="([^"]*)"/.exec(p('<i data-largura="{{x}}"></i>', x))![1];
  expect(['72%', '72,5', '180%', '-4', 'red; }'].map(l)).toEqual(['width: 72%', 'width: 72.5%', 'width: 100%', 'width: 0%', 'width: 0%']);
  expect(p('<i style="color: red" data-largura="{{x}}"></i>', '5')).toContain('style="color: red; width: 5%"');
});
it('sinal da variação', () => {
  const s = (x: string) => /data-sinal="(\w+)"/.exec(p('<em data-sinal="{{x}}">{{x}}</em>', x))![1];
  expect(['+12%', '12', '-3%', '−3,5%', '0%', 'estável', '▼ 4%', '▲ 4%'].map(s)).toEqual(['sobe', 'sobe', 'desce', 'desce', 'igual', 'igual', 'desce', 'sobe']);
});
it('número em português e em inglês', () => {
  expect(['1.234,56', '1,5', '1.5', '1.000', 'R$ 10', '-2 %', 'abc', ''].map(numeroDe)).toEqual([1234.56, 1.5, 1.5, 1000, 10, -2, null, null]);
});
it('diz o tipo de cada campo pelo lugar em que ele aparece', () => {
  expect(tiposDosCampos('<table data-tabela="{{a}}"></table><ul data-lista="{{b}}"></ul><i data-largura="{{c}}"></i>{{c}}<img src="{{d}}"><div data-barras="{{e}}"></div>{{f}}{{codigo_r}}'))
    .toEqual({ a: 'tabela', b: 'lista', c: 'porcentagem', d: 'imagem', e: 'barras', f: 'texto', codigo_r: 'codigo' });
});
it('o código vira uma vaga só quando o bloco é de código', () => {
  const h = '<pre title="{{codigo_r}}">{{codigo_r}}</pre>';
  expect(preencher(h, { codigo_r: '1 < 2' })).toBe('<pre title="1 &#60; 2">1 &#60; 2</pre>');
  expect(preencher(h, { codigo_r: '1 < 2' }, {}, {}, true)).toBe('<pre title="1 &#60; 2"><slot name="codigo"></slot></pre>');
  expect(criarLimpador(window)('<slot name="codigo"></slot>')).toBe('<slot name="codigo"></slot>');
});
it('as marcas passam pela limpeza antes e depois de preencher', () => {
  const h = '<table data-tabela="{{x}}"></table><ul data-lista="{{x}}"></ul>', limpar = criarLimpador(window);
  expect(preencher(limpar(h), { x: 'a\tb' })).toContain('<th>b</th>');
  expect(limpar(preencher(h, { x: 'a\tb' }))).toContain('<th>b</th>');
});
it('o rótulo de um campo repetido mantém o acento', () => {
  expect(['titulo_2', 'variacao', 'codigo_r', 'item1', 'nota_final'].map(rotuloDoCampo)).toEqual(['Título 2', 'Variação', 'Código R', 'Item 1', 'Nota final']);
});
