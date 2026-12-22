import { it, expect } from 'vitest';
import { projetoParaQmd, projetoParaHtml, medidaDoGrafico } from '../../nucleo/json-para-qmd';
import { pagina, projeto, codigo, caixa } from './base';
import type { Estilo } from '../../nucleo/tipos';
it('medidas em polegadas', () => {
  expect(medidaDoGrafico({ tipo: 'codigo', r: '1', id: 'a', largura: 'meia' }, pagina)[0]).toBe(3.362);
  expect(
    medidaDoGrafico({ tipo: 'codigo', r: '1', id: 'a', moldura: caixa(), mostrarCodigo: false }, pagina),
  ).toEqual([1.181, 0.984]);
});
it('seis tipos, cercas e prévia sem R', () => {
  const p = projeto(
    { ...codigo('a'), tipo: 'codigo', r: '"```"' },
    { tipo: 'forma', id: 'b', forma: 'oval', moldura: caixa() },
  );
  p.secoes.push({
    id: 's2',
    modo: 'fluxo',
    blocos: [
      { tipo: 'texto', id: 'c', html: '<p>Oi</p>', largura: 'meia' },
      { tipo: 'imagem', id: 'd', arquivo: 'x', descricao: '<b>', largura: 'meia' },
      { tipo: 'tabela', id: 'e', linhas: Array.from({ length: 200 }, () => ['<x>']) },
      {
        tipo: 'elemento',
        id: 'f',
        modelo: 'm',
        campos: { v: '<script>' },
        copia: { html: '<p>{{v}}</p>', css: 'p { color: red }' },
      },
    ],
  });
  const q = projetoParaQmd(p, {});
  for (const t of [
    '````{r}',
    'label: a',
    'left: 18mm',
    'top: 113mm',
    '50%',
    '.linha',
    '<p>Oi</p>',
    '&#60;b&#62;',
    'shadowrootmode="open"',
    '&#60;script&#62;',
  ])
    expect(q).toContain(t);
  expect(q.match(/<tr>/g)).toHaveLength(200);
  const html = projetoParaHtml(
    p,
    {},
    { a: { status: 'ok', saida: ['<a>'], avisos: [], erros: [], graficos: [] } },
    (x) => 'local/' + x,
  );
  expect(html).toContain('local/x');
  expect(html).toContain('&#60;a&#62;');
});
it('oculta código e saída, respeita cópia local e faixa do rodapé', () => {
  const p = projeto(
    {
      tipo: 'codigo',
      id: 'd9',
      r: 'barplot(vendas)',
      mostrarCodigo: false,
      mostrarResultado: false,
      moldura: { ...caixa(), largura: 112, altura: 78 },
    },
    {
      tipo: 'elemento',
      id: 'm',
      modelo: 'item',
      campos: {},
      copia: { html: 'local', css: '' },
      moldura: caixa(),
    },
  );
  p.secoes[0]!.rodape = false;
  const q = projetoParaQmd(p, {
    item: {
      tipo: 'html',
      nome: 'item',
      rotulo: 'Item',
      html: 'biblioteca',
      css: '',
      formato: 'rdarter/elemento',
      versao: 2,
      campos: [],
      exemplo: {},
    },
  });
  for (const t of [
    '.livre .inteira',
    'fig.width: 4.409',
    'fig.height: 3.071',
    'echo: false',
    'results: hide',
    'fig.show: hide',
    'local',
  ])
    expect(q).toContain(t);
  expect(q).not.toContain('biblioteca');
});
it('preserva a razão de 62% em gráficos automáticos estreitos', () => {
  expect(
    medidaDoGrafico(
      { tipo: 'codigo', id: 'a', r: '1', moldura: { ...caixa(), largura: 20, alturaAutomatica: true } },
      pagina,
    ),
  ).toEqual([0.787, 0.488]);
});

it('impede R embutido e abertura de chunks fora do código', () => {
  const ataque = '`r system("id")`\n```{r}\n1\n```';
  const p = projeto(
    { tipo: 'texto', id: 'a', html: '<p>' + ataque + '</p>', estilo: { fundo: '`r 1`' } },
    { tipo: 'tabela', id: 'b', linhas: [[ataque]] },
    { tipo: 'imagem', id: 'c', arquivo: 'foto.png', descricao: ataque, legenda: ataque },
    { tipo: 'elemento', id: 'd', modelo: 'item', campos: { x: ataque },
      copia: { html: '<p>{{x}}</p>', css: 'p::before{content:"`r 1`"}' } },
  );
  p.titulo = ataque;
  const q = projetoParaQmd(p, {});
  expect(q.replace(/^```(?:\{=html\})?$/gm, '')).not.toContain('`');
  expect(q).toContain('title: "\\u0060r system');
  expect(q.match(/&#96;r system/g)).toHaveLength(5);
  expect(q).toContain('content:"\\000060r 1\\000060"');
});
it.each([[19,'p'], [20,'h2'], [27,'h2'], [28,'h1'], [29,'h1']] as const)('título de %i px', (tamanho, tag) => {
  const p = projeto({ tipo: 'texto', id: 'a', html: '<p>Oi</p>', estilo: { tamanho, negrito: true } });
  expect(projetoParaQmd(p, {})).toContain('<' + tag + '>Oi');
});
it('título ganha 14 px acima; capa, texto comum e título com fundo não', () => {
  const html = (estilo: Estilo) => projetoParaHtml(projeto({ tipo: 'texto', id: 't', html: '<p>a</p>', estilo }), {}, {}, (t) => t);
  expect(html({ negrito: true, tamanho: 21 })).toContain('padding-top: 14px');
  for (const e of [{ negrito: true, tamanho: 30 }, { tamanho: 21 }, { negrito: true }, { negrito: true, tamanho: 21, recuo: 16 }])
    expect(html(e)).not.toContain('padding-top: 14px');
});
