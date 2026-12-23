import { describe, expect, it } from 'vitest';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { arquivoDoItem, codigoDoItem, htmlDoItem, itemDoArquivo, lerFuncao, montarItens, tamanhoDoItem, textoEmR, valoresQueServem } from '../../nucleo/item';
import { projetoParaQmd } from '../../nucleo/json-para-qmd';
import type { BlocoItem, Projeto } from '../../nucleo/tipos';
import { validarElemento, validarProjeto } from '../../nucleo/validar';

const item = (r: string, mais: Partial<BlocoItem> = {}): BlocoItem => ({ tipo: 'item', id: 'b1', modelo: 'x', rotulo: 'X', r, valores: {}, ...mais });
const ajustes = (r: string) => lerFuncao(r)?.ajustes;
const ultima = (b: BlocoItem) => codigoDoItem(b, PAGINA_PADRAO).split('\n').at(-1);

describe('leitura da função, sem rodar', () => {
  it('cada valor padrão vira um ajuste', () => {
    expect(ajustes(`f <- function(
  cor = "#141414",
  altura = 58, # Altura das plantas [10 a 100]
  n = 3L,
  borda = TRUE,
  tipo = c("capa", 'capítulo'), # Composição
  titulo = "Definição",
  texto = "um\\ndois",
  dados,
  largura,
  base = mean(1:3),
  ...,
  cor_do_fundo = '#ffffff'
) { NULL }`)).toEqual([
      { nome: 'cor', rotulo: 'Cor', tipo: 'cor', padrao: '#141414' },
      { nome: 'altura', rotulo: 'Altura das plantas', tipo: 'numero', padrao: 58, inteiro: false, minimo: 10, maximo: 100 },
      { nome: 'n', rotulo: 'N', tipo: 'numero', padrao: 3, inteiro: true },
      { nome: 'borda', rotulo: 'Borda', tipo: 'chave', padrao: true },
      { nome: 'tipo', rotulo: 'Composição', tipo: 'lista', padrao: 'capa', opcoes: ['capa', 'capítulo'] },
      { nome: 'titulo', rotulo: 'Título', tipo: 'texto', padrao: 'Definição', longo: false },
      { nome: 'texto', rotulo: 'Texto', tipo: 'texto', padrao: 'um\ndois', longo: true },
      { nome: 'dados', rotulo: 'Dados', tipo: 'variavel' },
      { nome: 'largura', rotulo: 'Largura', tipo: 'medida' },
      { nome: 'cor_do_fundo', rotulo: 'Cor do fundo', tipo: 'cor', padrao: '#ffffff' },
    ]);
  });
  it('vírgula, parêntese, aspas e # dentro de um texto não confundem', () => {
    expect(ajustes(`f = function(a = "x, y) # não", b = 'diz "oi"', c = r"(a\\b, "c")", d = "fim \\"aqui\\"") 1`)?.map((a) => 'padrao' in a && a.padrao))
      .toEqual(['x, y) # não', 'diz "oi"', 'a\\b, "c"', 'fim "aqui"']);
  });
  it('a última função definida é o item; as de dentro e as chamadas não contam', () => {
    expect(lerFuncao('aux <- function(z = 1) z\nitem <- \\(n = 2) { dentro <- function(k = 3) k; dentro() }\nx <- sapply(1:3, function(i = 9) i)')?.nome).toBe('item');
    expect(['x <- 1', '', 'f <- function(a = 1', '# f <- function() 1', '"f <- function() 1"'].map(lerFuncao)).toEqual([null, null, null, null, null]);
  });
  it('o comentário vale para o parâmetro que termina a linha', () => {
    expect(ajustes('f <- function(a = 1, b = 2 # Segundo [0 a 5]\n) a')?.map((a) => a.rotulo)).toEqual(['A', 'Segundo']);
    expect(ajustes('f <- function(a = 1, # Meio [0,5 a 1,5]\n b = 2) a')?.[0]).toMatchObject({ rotulo: 'Meio', minimo: 0.5, maximo: 1.5 });
  });
});

describe('código que o R recebe', () => {
  it('só os ajustes mudados entram na chamada; a lista manda sempre um valor', () => {
    const r = 'f <- function(a = 1, t = c("x", "y"), s = "o") a';
    expect(ultima(item(r))).toBe('f(t = "x")');
    expect(ultima(item(r, { valores: { a: 2.5, t: 'y', s: 'diz "a\\b"\nfim' } }))).toBe('f(a = 2.5, t = "y", s = "diz \\"a\\\\b\\"\\nfim")');
  });
  it('um valor de tipo errado ou fora da lista vale o da função', () => {
    expect(ultima(item('f <- function(a = 1, t = c("x", "y"), k = TRUE) a', { valores: { a: '2); system("x")', t: 'z', k: 'não' } }))).toBe('f(t = "x")');
  });
  it('a variável entra só como nome', () => {
    const r = 'f <- function(dados) dados';
    expect(ultima(item(r, { valores: { dados: 'vendas' } }))).toBe('f(dados = vendas)');
    expect(ultima(item(r, { valores: { dados: 'system("x")' } }))).toMatch(/^stop\("Escolha no painel a variável/);
    expect(ultima(item(r))).toMatch(/^stop/);
  });
  it('sorteio, largura e altura', () => {
    const r = 'f <- function(largura, altura, sorteio = 3) 1', moldura = { x: 0, y: 0, largura: 100, altura: 40, alturaAutomatica: false };
    expect(codigoDoItem(item(r, { moldura, valores: { sorteio: 9 } }), PAGINA_PADRAO).split('\n').slice(-2)).toEqual(['set.seed(9)', 'f(largura = 100, altura = 40, sorteio = 9)']);
    expect(tamanhoDoItem(item(r), PAGINA_PADRAO)).toEqual({ largura: 174, altura: 107.9 });
    expect(tamanhoDoItem(item(r, { alturaDoDesenho: 50 }), PAGINA_PADRAO).altura).toBe(50);
  });
  it('sem função, a mensagem diz o que falta', () => { expect(ultima(item('1 + 1'))).toMatch(/^stop\("Escreva uma função/); });
  it('textoEmR não deixa sair das aspas', () => { expect(textoEmR('a"\\\u0001\t')).toBe('"a\\"\\\\\\x01\\t"'); });
  it('a função nova mantém os valores que ainda servem', () => {
    expect(valoresQueServem('f <- function(a = 1, t = c("x", "y")) a', { a: 5, t: 'velho', sumiu: 1 })).toEqual({ a: 5 });
  });
});

describe('resultado em HTML', () => {
  it('desenho primeiro, textos escapados, tabela e caixa isolada', () => {
    const html = htmlDoItem('Folha "1"', [{ tipo: 'texto', paragrafos: ['<b>a</b>', 'b\nc'] }, { tipo: 'tabela', linhas: [['n'], ['1']], numericas: [true] }, { tipo: 'html', html: '<i>x</i>', css: 'i { color: red }' }], ['a.svg']);
    expect(html.indexOf('a.svg')).toBeLessThan(html.indexOf('escrito'));
    expect(html).toContain('<p>&#60;b&#62;a&#60;/b&#62;</p><p>b<br>c</p>');
    expect(html).toContain('<td style="text-align: right">1</td>');
    expect(html).toMatch(/<template shadowrootmode="open"><style>[\s\S]*i \{ color: red \}[\s\S]*<i>x<\/i><\/template>/);
  });
  it('o PDF monta os itens com o HTML já limpo', async () => {
    const dados = JSON.stringify({ rotulo: 'X', partes: [{ tipo: 'html', html: '<img onerror=1>', css: '' }], graficos: [] }).replaceAll('<', '&#60;').replaceAll('>', '&#62;');
    expect(await montarItens(`<p>a</p><pre class="dados-do-item">${dados}</pre>`, async (t) => t.map((x) => x.replace(' onerror=1', '')))).toMatch(/^<p>a<\/p><div class="figura"[\s\S]*<img><\/template>/);
    await expect(montarItens('<pre class="dados-do-item">{"partes":[{"tipo":"outro"}],"graficos":[]}</pre>', async (t) => t)).rejects.toThrow('item');
  });
});

describe('arquivos e formato', () => {
  const projeto = (b: unknown): unknown => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'T', pagina: PAGINA_PADRAO, secoes: [{ id: 's', modo: 'fluxo', blocos: [b] }] });
  it('o validador aceita o item e recusa valor estranho e o antigo bloco de folhas', () => {
    expect(validarProjeto(projeto(item('f <- function() 1', { valores: { a: 1, b: 'x', c: true }, alturaDoDesenho: 40 }))).ok).toBe(true);
    for (const ruim of [{ valores: { a: null } }, { valores: { a: [1] } }, { valores: { a: Infinity } }, { r: 1 }, { alturaDoDesenho: 0 }]) expect(validarProjeto(projeto({ ...item('x'), ...ruim })).ok).toBe(false);
    expect(validarProjeto(projeto({ tipo: 'folhas', id: 'b1', composicao: 'capa', semente: 1, topo: 0 })).ok).toBe(false);
    expect(validarElemento({ formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: 'a', rotulo: 'A', r: 'f', icone: '"><x' }).ok).toBe(false);
  });
  it('exportar e importar devolve o mesmo item, e um .R comum também serve', () => {
    const e = itemDoArquivo('minha_caixa <- function(a = 1) a\n', ['minha-caixa'])!;
    expect(e).toMatchObject({ nome: 'minha-caixa-2', rotulo: 'Minha caixa', icone: 'item' });
    const volta = itemDoArquivo(arquivoDoItem({ ...e, rotulo: 'Capa: verde', icone: 'folhas' }), [])!;
    expect(volta).toEqual({ ...e, nome: 'capa-verde', rotulo: 'Capa: verde', icone: 'folhas' });
    expect(itemDoArquivo('x <- 1', [])).toBeNull();
  });
  it('o .qmd leva a função, a chamada e os ajudantes uma vez só', () => {
    const p = projeto(item('f <- function(sorteio = 2) plot(1)')) as Projeto;
    const levado = projetoParaQmd(p, {}, 'mostrar_item <- 1');
    expect(levado).toContain('#| include: false\n\nmostrar_item <- 1');
    expect(levado).toContain('local({\nf <- function(sorteio = 2) plot(1)\nmostrar_item(f(), sorteio = 2)\n})');
    expect(projetoParaQmd(p, {})).toMatch(/#\| item: "X"[\s\S]*set\.seed\(2\)\nf\(\)/);
    expect(projetoParaQmd(projeto({ tipo: 'texto', id: 'b1', html: '' }) as Projeto, {}, 'mostrar_item')).not.toContain('mostrar_item');
  });
});
