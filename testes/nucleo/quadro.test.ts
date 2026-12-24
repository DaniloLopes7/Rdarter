// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { camposDoHtml, criarLimpador, erroDoCss, lerPropriedade, montarSombra } from '../../nucleo/elemento';
import { PECAS } from '../../nucleo/pecas';
import { alinharPecas, alturaDaPeca, emQuadro, inserirPeca, duplicarPecas, lerQuadro, levarPecas, medirPeca, moverPecas, mudarQuadro, nomearPeca, porTextoNaPeca, textoDaPeca, tirarPecas, mudarMarca, marcaDaPeca, type Desenho } from '../../nucleo/quadro';

const peca = (nome: string) => PECAS.find(p => p.nome === nome)!;
const vazio: Desenho = { html: '<div class="quadro" data-quadro>\n</div>', css: '.quadro {\n  width: 640px;\n  min-height: 200px;\n  color: #17181a;\n}', exemplo: {} };
const com = (...nomes: string[]) => nomes.reduce((d, n, i) => inserirPeca(d, peca(n), { x: 24, y: 20 + i * 60 }).desenho, vazio);
const classes = (d: Desenho) => lerQuadro(d.html, d.css)!.pecas.map(p => p.classe);

describe('ler', () => {
  it('o tamanho e as peças, na ordem do código', () => {
    const d = com('Título', 'Parágrafo');
    expect(lerQuadro(d.html, d.css)).toMatchObject({ largura: 640, altura: 200, seletor: '.quadro', pecas: [{ indice: 0, etiqueta: 'h3', classe: 'titulo' }, { indice: 1, etiqueta: 'p', classe: 'paragrafo' }] });
    expect(lerQuadro('<div class="quadro">a</div>', '')).toBeNull();
  });
  it('não se confunde com comentário, aspas, etiqueta sem fim nem item sem fechamento', () => {
    const q = lerQuadro('<!-- <div data-quadro> --><section data-quadro><img alt="a > b"><hr><ul class="x"><li>a<li>b</ul><br/><p title=\'</p>\'>c</p></section><p>fora</p>', '')!;
    expect(q.pecas.map(p => p.etiqueta)).toEqual(['img', 'hr', 'ul', 'br', 'p']);
    expect(q.pecas[2]!.html).toBe('<ul class="x"><li>a<li>b</ul>');
  });
  it('a classe que duas peças dividem não identifica nenhuma', () => {
    expect(lerQuadro('<div data-quadro><p class="a b">1</p><p class="a">2</p></div>', '')!.pecas.map(p => p.classe)).toEqual(['b', null]);
  });
});

describe('inserir', () => {
  it('põe a peça no lugar pedido e não repete classe nem campo', () => {
    const a = inserirPeca(vazio, peca('Título'), { x: 24, y: 20 }), b = inserirPeca(a.desenho, peca('Título'), { x: 100.4, y: 80.6 });
    expect([a.classe, b.classe]).toEqual(['titulo', 'titulo-2']);
    expect(lerPropriedade(b.desenho.css, 'margin', '.titulo')).toBe('20px 0 0 24px');
    expect(lerPropriedade(b.desenho.css, 'margin', '.titulo-2')).toBe('81px 0 0 100px');
    expect(camposDoHtml(b.desenho.html)).toEqual(['titulo', 'titulo_2']);
    expect(b.desenho.exemplo).toMatchObject({ titulo: 'Título', titulo_2: 'Título' });
  });
  it('em um elemento sem quadro, a peça entra na sequência e o elemento continua acompanhando a largura', () => {
    const { desenho } = inserirPeca({ html: '<div class="a">\n  <b>oi</b>\n</div>', css: '.a { color: red; }', exemplo: {} }, peca('Parágrafo'));
    expect(desenho.html).toBe('<div class="a">\n  <b>oi</b>\n  <p class="paragrafo">{{texto}}</p>\n</div>');
    expect(lerPropriedade(desenho.css, 'width', '.paragrafo')).toBeNull();
    expect(inserirPeca({ html: '', css: '', exemplo: {} }, peca('Título')).desenho.html).toBe('<h3 class="titulo">{{titulo}}</h3>');
  });
  it.each(PECAS.map(p => [p.nome, p] as const))('%s: o código é válido, passa inteiro pela limpeza e tem exemplo', (_, p) => {
    const { desenho: d, classe } = inserirPeca(vazio, p, { x: 0, y: 0 });
    expect(erroDoCss(d.css)).toBeNull();
    expect(criarLimpador(window)(d.html)).toBe(d.html.replace('data-quadro', 'data-quadro=""'));
    expect(camposDoHtml(d.html).filter(c => !d.exemplo[c])).toEqual([]);
    expect(lerQuadro(d.html, d.css)!.pecas[0]!.classe).toBe(classe);
    // Nenhuma peça usa seletor que alcance as outras.
    expect(p.css.split('\n').filter(l => l.includes('{')).every(l => l.split(',').every(s => s.trim().startsWith('&')))).toBe(true);
  });
});

describe('mudar', () => {
  it('mover troca só o lugar e mantém a folga de baixo', () => {
    const d = moverPecas(com('Tabela', 'Título'), { tabela: { x: 40, y: 12 } });
    expect(lerPropriedade(d.css, 'margin', '.tabela')).toBe('12px 0 20px 40px');
    expect(lerPropriedade(d.css, 'margin', '.titulo')).toBe('80px 0 0 24px');
  });
  it('aceita posição escrita em propriedades separadas', () => {
    const d = moverPecas({ ...vazio, html: '<div data-quadro><p class="a">x</p></div>', css: '.a { margin-top: 4px; margin-left: 9px; color: red }' }, { a: { x: 5, y: 6 } });
    expect(d.css).not.toMatch(/margin-(top|left)/); expect(lerPropriedade(d.css, 'margin', '.a')).toBe('6px 0 0 5px');
  });
  it('medir muda o tamanho, e altura nula volta a seguir o conteúdo', () => {
    let d = medirPeca(com('Caixa'), 'caixa', { x: 1, y: 2, largura: 99.6, altura: 40 });
    expect([lerPropriedade(d.css, 'width', '.caixa'), lerPropriedade(d.css, 'height', '.caixa')]).toEqual(['100px', '40px']);
    d = medirPeca(d, 'caixa', { x: 1, y: 2, largura: 100, altura: null });
    expect(lerPropriedade(d.css, 'height', '.caixa')).toBeNull();
  });
  it('o quadro muda de tamanho sem mexer nas peças', () => {
    const d = mudarQuadro(com('Título'), { largura: 800, altura: 120 });
    expect(lerQuadro(d.html, d.css)).toMatchObject({ largura: 800, altura: 120 });
  });
  it('tirar leva o HTML, as regras e os exemplos da peça, e nada mais', () => {
    const d = tirarPecas(com('Indicador', 'Título', 'Título'), ['indicador', 'titulo']);
    expect(classes(d)).toEqual(['titulo-2']);
    expect(d.css).not.toMatch(/\.indicador|\.titulo\b(?!-2)/);
    expect(Object.keys(d.exemplo)).toEqual(['titulo_2']);
    expect(d.html).toBe('<div class="quadro" data-quadro>\n  <h3 class="titulo-2">{{titulo_2}}</h3>\n</div>');
  });
  it('duplicar cria classes, regras e campos próprios, um pouco abaixo', () => {
    const { desenho: d, classes: novas } = duplicarPecas(com('Indicador'), ['indicador'], { indicador: { x: 24, y: 20 } });
    expect(novas).toEqual(['indicador-2']);
    expect(lerPropriedade(d.css, 'margin', '.indicador-2')).toBe('36px 0 0 40px');
    expect(d.css.split('.indicador-2').length).toBe(d.css.split(/\.indicador\b(?!-)/).length);
    const { exemplo } = d;
    for (const c of ['rotulo', 'valor', 'variacao']) expect(exemplo[c + '_2']).toBe(exemplo[c]);
    expect(new Set(camposDoHtml(d.html)).size).toBe(6);
  });
  it('frente e trás mudam a ordem no código', () => {
    const d = com('Título', 'Parágrafo', 'Caixa');
    expect(classes(levarPecas(d, ['titulo'], 'frente'))).toEqual(['paragrafo', 'caixa', 'titulo']);
    expect(classes(levarPecas(d, ['caixa', 'paragrafo'], 'tras'))).toEqual(['paragrafo', 'caixa', 'titulo']);
  });
  it('peça escrita à mão ganha uma classe própria na hora de mover', () => {
    const d: Desenho = { ...vazio, html: '<div class="quadro" data-quadro><p>1</p><p class="a">2</p><p class=\'a\'>3</p></div>' };
    const { desenho, classe } = nomearPeca(d, 2);
    expect(classe).toBe('peca');
    expect(desenho.html).toContain('<p class="a peca">3</p>');
    expect(nomearPeca(desenho, 0).desenho.html).toContain('<p class="peca-2">1</p>');
    expect(nomearPeca(desenho, 2)).toEqual({ desenho, classe: 'peca' });
  });
  it('liga e desliga uma marca na etiqueta da peça', () => {
    const d = mudarMarca(com('Tabela'), 'tabela', 'data-total', true);
    expect(marcaDaPeca(d.html, 'tabela', 'data-total')).toBe(true);
    expect(mudarMarca(d, 'tabela', 'data-total', false)).toEqual(com('Tabela'));
  });
});

it('um elemento em fluxo vira uma peça só, com as mesmas regras', () => {
  const d = emQuadro({ html: '<div class="cartao">\n  <b>{{a}}</b>\n</div>\n', css: '.cartao { padding: 9px; margin: 3px }', exemplo: { a: '1' } }, { largura: 600, altura: 90 });
  expect(d.html).toBe('<div class="quadro" data-quadro>\n  <div class="cartao">\n  <b>{{a}}</b>\n</div>\n</div>');
  expect(lerQuadro(d.html, d.css)).toMatchObject({ largura: 600, altura: 90, pecas: [{ classe: 'cartao' }] });
  expect([lerPropriedade(d.css, 'margin', '.cartao'), lerPropriedade(d.css, 'width', '.cartao'), lerPropriedade(d.css, 'padding', '.cartao')]).toEqual(['0px 0 0 0px', '600px', '9px']);
  // Mais de um elemento na raiz, ou texto solto: uma caixa em volta.
  expect(emQuadro({ html: 'oi <b>a</b>', css: '', exemplo: {} }, { largura: 600, altura: 90 }).html).toContain('<div class="conteudo">oi <b>a</b></div>');
  expect(emQuadro(d, { largura: 1, altura: 1 })).toBe(d);
});

it('texto fixo ou campo', () => {
  const d = com('Título', 'Indicador');
  expect(textoDaPeca(d.html, 'titulo')).toEqual({ texto: '{{titulo}}', campo: 'titulo' });
  expect(textoDaPeca(d.html, 'indicador')).toBeNull();
  const fixo = porTextoNaPeca(d, 'titulo', 'Vendas < metas & {{x}}');
  expect(textoDaPeca(fixo.html, 'titulo')).toEqual({ texto: 'Vendas < metas & {{x}}', campo: null });
  expect(camposDoHtml(fixo.html)).not.toContain('x');
});

it('a sombra de um quadro escala com o lugar, e a dos outros não muda', () => {
  const d = com('Título');
  expect(montarSombra(d.html, d.css)).toMatch(/container-type:\s*inline-size[\s\S]*tan\(atan2\(100cqw,\s*640px\)\)/);
  expect(montarSombra('<div class="quadro">x</div>', '.quadro { width: 9px }')).not.toMatch(/cqw|data-quadro/);
});

it('uma peça que cresce ganha altura mínima; a imagem, altura exata', () => {
  const d = medirPeca(medirPeca(com('Tabela', 'Imagem'), 'tabela', { x: 0, y: 0, largura: 300, altura: 90 }), 'imagem', { x: 0, y: 0, largura: 50, altura: 40 });
  expect([lerPropriedade(d.css, 'min-height', '.tabela'), lerPropriedade(d.css, 'height', '.tabela'), lerPropriedade(d.css, 'height', '.imagem')]).toEqual(['90px', null, '40px']);
  expect([alturaDaPeca(d.css, 'tabela'), alturaDaPeca(com('Título').css, 'titulo')]).toEqual([90, null]);
});
it('alinha uma peça com o quadro e várias entre si', () => {
  const a = { x: 10, y: 10, largura: 100, altura: 20 }, b = { x: 60, y: 50, largura: 200, altura: 40 }, q = { largura: 640, altura: 200 };
  expect(alinharPecas({ a }, q, 'centro')).toEqual({ a: { x: 270, y: 10 } });
  expect(alinharPecas({ a, b }, q, 'direita')).toEqual({ a: { x: 160, y: 10 }, b: { x: 60, y: 50 } });
  expect(alinharPecas({ a, b }, q, 'topo')).toEqual({ a: { x: 10, y: 10 }, b: { x: 60, y: 10 } });
});
