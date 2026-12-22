import { expect, it } from 'vitest';
import { intercalar, montarCartoes, marcasDoCartao } from '../../nucleo/cartao';
import type { BlocoCodigo } from '../../nucleo/tipos';

const r = 'notas <- c(1, 2)\nnotas + 1\nseq(1,\n  3)';
it('cada saída entra abaixo da linha que a gerou, com ## na frente', () => {
  expect(intercalar(r, ['[1] 2 3', '[1] 1 2 3'], [2, 4])).toEqual([
    { classe: 'fonte', texto: 'notas <- c(1, 2)\nnotas + 1' }, { classe: 'resultado', texto: '## [1] 2 3' },
    { classe: 'fonte', texto: 'seq(1,\n  3)' }, { classe: 'resultado', texto: '## [1] 1 2 3' },
  ]);
});
it('sem as linhas, as saídas ficam no fim; várias da mesma linha ficam juntas', () => {
  expect(intercalar('a\nb', ['x', 'y\nz']).map(t => t.texto)).toEqual(['a\nb', '## x\n## y\n## z']);
  expect(intercalar('max(a); min(a)', ['1', '2'], [1, 1]).at(-1)!.texto).toBe('## 1\n## 2');
  expect(intercalar('a', ['x'], [99]).map(t => t.texto)).toEqual(['a', '## x']);
});
it('o HTML escapa o código e a saída, e colore números, funções e comentários', () => {
  const b: BlocoCodigo = { tipo: 'codigo', id: 'b1', r: 'c("<b>", 7.5) # oi & tchau', aparencia: 'cartao' };
  const html = montarCartoes(marcasDoCartao(b, { status: 'ok', saida: ['<i>&'], linhas: [1], avisos: [], erros: [], graficos: [] }));
  expect(html).toBe('<div class="linhas"><pre class="fonte"><span class="f">c</span>(<span class="t">&#34;&#60;b&#62;&#34;</span>, <span class="n">7.5</span>) <span class="c"># oi &#38; tchau</span></pre><pre class="resultado">## &#60;i&#62;&#38;</pre></div>');
});
it('lê as entidades que o R escreve, e não mexe em bloco comum', () => {
  expect(montarCartoes('<pre class="fonte cartao">a &#60;- 1&#9;&#96;b&#96;</pre>\n\n<pre class="resultado" data-linha="1">[1] 1</pre>\n'))
    .toBe('<div class="linhas"><pre class="fonte">a <span class="a">&#60;-</span> <span class="n">1</span>\t`b`</pre><pre class="resultado">## [1] 1</pre></div>');
  const comum = '<p>x</p><pre class="fonte">1</pre><pre class="resultado">[1] 1</pre>';
  expect(montarCartoes(comum)).toBe(comum);
});
