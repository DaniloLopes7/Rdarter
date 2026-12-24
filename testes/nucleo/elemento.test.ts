// @vitest-environment jsdom
import { it, expect } from 'vitest';
import * as e from '../../nucleo/elemento';
it('campos únicos escapados e rótulos', () => {
  expect(e.camposDoHtml('{{á}} {{ á }} {{item1}}')).toEqual(['á', 'item1']);
  expect(e.preencher('{{titulo}} {{descricao}} {{item1}}', { titulo: '<script><b>' })).toBe(
    '&#60;script&#62;&#60;b&#62; Descrição Item 1',
  );
  expect(e.nomeDoElemento('Citação', ['citacao'])).toBe('citacao-2');
});
it('separa e limpa', () => {
  const r = e.separarHtml(
    '<title>Oi</title><style>@import "x";p{background:url(https://x);color:red}</style><p onclick="x">Oi<script>x</script></p>',
    window,
  );
  expect(r.titulo).toBe('Oi');
  expect(r.html).toBe('<p>Oi</p>');
  expect(r.css).toContain('color:red');
  expect(r.css).not.toMatch(/import|https/);
});
it('altera só a primeira regra, ou a do seletor pedido', () => {
  const css = e.mudarPropriedades('p{color:red;/*a*/content:"a;b"} b{color:red}', { color: 'blue' });
  expect(e.lerPropriedade(css, 'color')).toBe('blue');
  expect(css).toContain('/*a*/');
  expect(css).toContain('"a;b"');
  expect(css).toContain('b{color:red}');
  expect(e.problemaDoCss('p{')).toBe('CSS: falta fechar uma chave }');
  const b = e.mudarPropriedades(css, { color: 'green' }, 'b');
  expect([e.lerPropriedade(b, 'color'), e.lerPropriedade(b, 'color', 'b')]).toEqual(['blue', 'green']);
  expect(e.lerPropriedade(e.mudarPropriedades(css, { width: '9px' }, '.novo'), 'width', '.novo')).toBe('9px');
  expect(e.mudarPropriedades(css, { width: null }, '.novo')).toBe(css);
});
it('preserva URL local e retira importação e URL externa disfarçadas', () => {
  const css = e.limparCss('@IMPORT "x";p{background:url("foto.png");cursor:u\\72l(//fora/a);color:blue}');
  expect(css).toContain('foto.png');
  expect(css).not.toMatch(/fora|IMPORT/);
});
it('limpa atributos perigosos no HTML e preserva campos', () => {
  const html = e.criarLimpador(window)(
    '<a href="javascript:alert(1)" onclick="x">{{titulo}}</a><iframe></iframe><img style="background:url(https://x)" onerror="x">',
  );
  expect(html).toContain('{{titulo}}');
  expect(html).not.toMatch(/onclick|onerror|javascript|iframe|https/);
});
it('retira a aparência que deixa a lista do select sair do elemento', () => {
  for (const css of ['select{appearance:base-select;color:red}', 'select{-webkit-APPEARANCE:Base-Select!important;color:red}', 'select{appear\\61nce:base-sel\\65 ct;color:red}',
    'select{appearance:base-/**/select;color:red}', 'select{--x:base-select;appearance:var(--x);color:red}', '@supports (color:red){select{&:hover{appearance:base-select;color:red}}}',
    'select{color:red}::picker(select){position:fixed}', 'select{color:red}select::PICKER(select){position:fixed}', 'select{color:red}::pic\\6b er(select){position:fixed}', 'select{color:red;&::picker(select){position:fixed}}'])
    expect([css, e.limparCss(css)]).toEqual([css, expect.not.stringMatching(/appear|pic\\?|position/i)]);
  expect(e.limparCss('select{appearance:base-select;color:red}')).toContain('color:red');
  expect(e.limparCss('button{appearance:none;-webkit-appearance:button}.picker{color:red}')).toBe('button{appearance:none;-webkit-appearance:button}.picker{color:red}');
  expect(e.criarLimpador(window)('<select style="appearance:base-select;color:red"></select>')).toBe('<select style="color:red"></select>');
});
it('retira os atributos que abrem uma camada por cima do app', () => {
  const html = e.criarLimpador(window)('<button popovertarget="x" popovertargetaction="show" command="show-modal" commandfor="d">a</button><div popover id="x">b</div><dialog id="d">c</dialog>');
  expect(html).toContain('a</button>');
  expect(html).not.toMatch(/popover|command/);
});
it('reconhece erros e remove uma propriedade sem alterar a segunda regra', () => {
  expect(e.problemaDoCss('p{}}')).toBe('CSS: há uma chave } sobrando');
  expect(e.problemaDoCss('')).toBe('Crie uma regra no CSS para usar os ajustes');
  expect(e.mudarPropriedades('p{color:red} b{color:blue}', { color: null })).not.toContain('red');
});
it('mantém uma declaração local quando a URL remota é removida de estilo inline', () => {
  const limpo = e.criarLimpador(window)('<p style="color:blue;background:url(https://fora)">ok</p>');
  expect(limpo).not.toContain('fora');
  expect(limpo).toContain('blue');
});
it('distingue CSS estragado de CSS vazio ou sem regra', () => {
  expect(e.limparCss('.a { color: red')).toBe('');
  expect(e.erroDoCss('.a { color: red')).toBe('CSS: falta fechar uma chave }');
  expect(e.erroDoCss('.a } color')).toMatch(/^CSS: /);
  for (const css of ['', '  ', '/* nada */', '.a { color: red }', '@media print { p { color: red } }']) expect(e.erroDoCss(css)).toBeNull();
});
it('tira imagem que não está no projeto nem dentro do próprio HTML', () => {
  const limpar = e.criarLimpador(window);
  for (const fora of ['https://x/a.png', 'HTTP://x/a.png', '//x/a.png', '\\\\x\\a.png', '/etc/a.png', 'file:///a.png', '../a.png', 'imagens/../../a.png', 'data:text/html,x', 'blob:x', ' https://x']) {
    expect(limpar(`<p>a<img src="${fora}" alt="b"></p>`)).not.toContain('src');
    expect(limpar(`<img srcset="a.png 1x, ${fora} 2x">`)).not.toContain('srcset');
    expect(limpar(`<svg><image href="${fora}" xlink:href="${fora}"></image></svg>`)).not.toMatch(/href/);
    expect(limpar(`<table background="${fora}"></table>`)).not.toContain('background');
  }
  for (const dentro of ['imagens/a b.png', 'data:image/png;base64,AAAA', './a.png', '{{foto}}'])
    expect(limpar(`<img src="${dentro}">`)).toContain(`src="${dentro}"`);
  expect(limpar('<img srcset="a.png 1x, b.png 2x">')).toContain('srcset');
  expect(limpar('<a href="https://x">x</a>')).toContain('https://x');
});
it('o valor de um campo não vira endereço de fora nem código', () => {
  const p = (html: string, x: string) => e.preencher(html, { x });
  expect(p('<img src="{{x}}">', 'https://fora/a.png')).toBe('<img src="">');
  expect(p('<img src="imagens/{{x}}">', '../../segredo.png')).toBe('<img src="imagens/">');
  expect(p("<a href='{{x}}'>{{x}}</a>", 'javascript:alert(1)')).toBe("<a href=''>javascript:alert(1)</a>");
  expect(p('<a href="{{x}}">', 'https://bom.com')).toBe('<a href="https://bom.com">');
  expect(p('<img src="{{x}}"><p title="{{x}}">', 'imagens/a.png')).toBe('<img src="imagens/a.png"><p title="imagens/a.png">');
});
it('a fonte de um campo entra só onde há texto', () => {
  const fontes = { titulo: 'Lora', link: 'Lora', dica: 'Lora' }, campos = { titulo: '<b>', link: 'https://a', dica: 'oi' };
  expect(e.preencher('<p title="{{titulo}} >">{{titulo}} {{texto}}</p>', { ...campos, texto: 'x' }, {}, fontes)).toBe(
    '<p title="&#60;b&#62; >"><font style="font-family: &#39;Lora&#39;, Tinos, serif">&#60;b&#62;</font> x</p>',
  );
  expect(e.preencher('<a href={{link}}>a</a><!-- {{dica}} --><textarea>{{dica}}</textarea>', campos, {}, fontes)).not.toContain('<font');
  expect(e.preencher('<svg><path/><text>{{dica}}</text></svg>{{dica}}', campos, {}, fontes)).toMatch(/<text><tspan style="[^"]+">oi<\/tspan><\/text><\/svg><font style="[^"]+">oi<\/font>$/);
  // Nome fora da regra não chega ao estilo.
  expect(e.preencher('{{dica}}', campos, {}, { dica: "x'; color: red" })).toBe('oi');
  // A limpeza da janela roda depois e não pode tirar a etiqueta.
  expect(e.criarLimpador(window)(e.preencher('<p>{{dica}}</p>', campos, {}, fontes))).toMatch(/^<p><font style="font-family:.*Lora/);
});
it('a cópia leva as fontes e difere da biblioteca quando elas mudam', () => {
  const el = { formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'a', rotulo: 'A', html: '{{x}}{{y}}', css: '', campos: ['x', 'y'], exemplo: { x: '1' }, fontes: { x: 'Lora', y: 'Inter' } } as const;
  const e1 = { ...el, campos: [...el.campos] }, copia = e.copiaDoElemento(e1);
  expect(e.elementoParaBloco(e1, 'b1')).toMatchObject({ copia: { fontes: { x: 'Lora', y: 'Inter' } } });
  expect(e.mesmaCopia(e1, { ...copia, fontes: { y: 'Inter', x: 'Lora' } })).toBe(true);
  expect(e.mesmaCopia(e1, { ...copia, fontes: { x: 'Lora' } })).toBe(false);
  expect(e.comFonteNoCampo({ x: 'Lora' }, 'x', null)).toBeUndefined();
  expect(e.comFonteNoCampo(undefined, 'x', 'Lora')).toEqual({ x: 'Lora' });
});
