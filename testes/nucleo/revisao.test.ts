import { describe, expect, it } from 'vitest';
import { letrasDoCss, problemasDeFonte, revisar, type FolhaMedida, type TextoNaPagina } from '../../nucleo/revisao';
import type { Bloco, Estilo, Projeto, Secao } from '../../nucleo/tipos';
import { congelar, pagina, projeto } from './base';

const quieta: Projeto['pagina'] = { ...pagina, rodape: { numero: false, titulo: false, data: false } };
const m = (x: number, y: number, largura = 100, altura = 40, alturaAutomatica = false) => ({ x, y, largura, altura, alturaAutomatica });
const texto = (id: string, t: string, estilo: Estilo = { fonte: 'Inter' }, moldura = m(18, 20)): Bloco => ({ tipo: 'texto', id, html: `<p>${t}</p>`, estilo, moldura });
const grafico = (id: string, r: string, mais: Partial<Bloco> = {}) => ({ tipo: 'codigo', id, r, moldura: m(18, 80), camada: 2, ...mais }) as Bloco;
const meu = (id: string, css: string): Bloco => ({ tipo: 'elemento', id, modelo: 'rio-medida', campos: { valor: '2×' }, copia: { html: '<b>{{valor}}</b>', css }, moldura: m(18, 140) });
const doc = (blocos: Bloco[], secao: Partial<Secao> = {}): Projeto => { const p = projeto(...blocos); return congelar({ ...p, pagina: quieta, secoes: [{ ...p.secoes[0]!, ...secao }] }); };
const escrito = (t: string, mais: Partial<TextoNaPagina> = {}): TextoNaPagina => ({ texto: t, x: 20, y: 20, largura: 40, altura: 4, corpo: 12, familia: 'Inter', contraste: 12, ...mais });
const folha = (numero: number, textos: TextoNaPagina[], vazio = { de: 0, ate: 40 }): FolhaMedida => ({ numero, largura: 210, altura: 297, textos, vazio });
const limpo = { corrigir: [], melhorar: [] };

describe('fontes', () => {
  it('lê a primeira fonte e o peso de cada regra, também na forma curta', () => {
    expect(letrasDoCss(`a { font: 300 104px/0.98 'Newsreader Display', serif; } b { font-family: "Inter", Arial; font-weight: bold } i { font: italic 12px Lora } u { font-size: 3px }`))
      .toEqual([{ familia: 'Newsreader Display', peso: 300 }, { familia: 'Inter', peso: 700 }, { familia: 'Lora' }]);
    expect(letrasDoCss('a { font')).toEqual([]);
  });
  it('avisa da fonte que não vai no PDF e do negrito que não existe', () => {
    expect(problemasDeFonte('a { font-family: Georgia, serif } b { font-family: sans-serif } c { font-family: inherit }').join()).toMatch(/não tem a fonte Georgia,/);
    expect(problemasDeFonte("a { font: 700 90px 'Newsreader Display' } b { font: 700 9px Inter }").join()).toMatch(/Newsreader Display 700\. Use/);
    expect(problemasDeFonte("a { font: 800 90px Inter; } b { font: 100 9px Inter }")).toEqual([]);
    const minha = [{ nome: 'Casa', arquivo: 'fontes/casa.woff2', peso: 700, italico: false }];
    expect(problemasDeFonte('a { font: 700 90px Casa }', minha)).toEqual([]);
  });
});

describe('o documento', () => {
  it('um documento cuidado passa sem nada', () => {
    const p = doc([{ tipo: 'forma', id: 'f', forma: 'retangulo', estilo: { fundo: '#0d2b2f' }, moldura: m(0, 0, 210, 297), camada: 1 }, texto('b1', 'Oi'), grafico('b2', 'par(bg = "#0d2b2f"); barplot(1:3, col = "#e8472b")'), meu('b3', "b { font: 300 90px 'Newsreader Display' }")]);
    expect(revisar(p, [folha(1, [escrito('Oi')])], { b1: { altura: 10 } })).toEqual(limpo);
  });
  it('o gráfico de fundo branco só é problema sobre um fundo colorido', () => {
    const r = 'barplot(1:3, col = "#e8472b")', forma: Bloco = { tipo: 'forma', id: 'f', forma: 'retangulo', estilo: { fundo: '#0d2b2f' }, moldura: m(0, 60, 210, 100), camada: 1 };
    const avisou = (p: Projeto) => revisar(p, [], {}).corrigir.some(t => t.includes('b2') && t.includes('fundo branco'));
    expect(avisou(doc([grafico('b2', r)]))).toBe(false);
    expect(avisou(doc([grafico('b2', r)], { fundo: '#ffffff' }))).toBe(false);
    expect(avisou(doc([grafico('b2', r)], { fundo: '#eaf0ec' }))).toBe(true);
    expect(avisou(doc([forma, grafico('b2', r)]))).toBe(true);
    // Transparente também sai branco: o R entrega uma imagem pintada.
    expect(avisou(doc([forma, grafico('b2', 'par(bg = NA); ' + r)]))).toBe(true);
    expect(avisou(doc([forma, grafico('b2', 'par(bg = "#0d2b2f"); ' + r)]))).toBe(false);
    expect(avisou(doc([forma, grafico('b2', r, { moldura: m(18, 200) })]))).toBe(false);
    expect(avisou(doc([forma, grafico('b2', r, { executar: false } as Partial<Bloco>)]))).toBe(false);
  });
  it('aponta o que deixa o documento comum', () => {
    const comum = revisar(doc([texto('b1', 'a', {}), texto('b2', 'b', {}), grafico('b3', 'barplot(1:3)'), texto('b4', 'c', {})]), [], {}).melhorar.join('\n');
    expect(comum).toMatch(/aparência padrão do R em b3/); expect(comum).toMatch(/Times New Roman/); expect(comum).toMatch(/Nenhum elemento foi feito/);
    // Escolher Times de propósito é uma escolha.
    expect(revisar(doc([texto('b1', 'a', { fonte: 'Times New Roman' })]), [], {})).toEqual(limpo);
  });
  it('o que é desenho de propósito não vira conselho', () => {
    const icone: Bloco = { tipo: 'elemento', id: 'i', modelo: 'rdarter-icone', campos: {}, copia: { html: '<svg viewBox="0 0 24 24"><path d="M0 0"></path></svg>', css: 'svg { width: 100% }' }, moldura: m(150, 20, 20, 20) };
    const foto: Bloco = { tipo: 'imagem', id: 'g', arquivo: 'imagens/a.png', descricao: 'A', moldura: m(0, 0, 210, 100) };
    const titulo = texto('t', 'Grande', { fonte: 'Inter', tamanho: 90 }, m(17.4, 40)), corpo = Array.from({ length: 8 }, (_, i) => texto('c' + i, 'Linha ' + i, { fonte: 'Inter' }, m(18, 110 + i * 10)));
    expect(revisar(doc([foto, titulo, icone, ...corpo]), [folha(1, [escrito('Grande', { encostado: true })])], {})).toEqual(limpo);
  });
  it('um título feito como peça, em duas linhas sobre a foto, também foi posto ali de propósito', () => {
    const foto: Bloco = { tipo: 'imagem', id: 'g', arquivo: 'imagens/a.png', descricao: 'A', moldura: m(0, 0, 210, 200) };
    const peca: Bloco = { tipo: 'elemento', id: 'p', modelo: 'rdarter-manchete', campos: { titulo: 'Quem mora\nperto da água' }, copia: { html: '<p>{{titulo}}</p>', css: "p { font: 500 180px/1 'Inter' }" }, moldura: m(8, 20) };
    const r = revisar(doc([foto, peca]), [folha(1, [escrito('Quem mora', { encostado: true }), escrito('perto da água', { encostado: true, y: 60 })])], {});
    expect(r.melhorar.filter((t) => t.includes('encosta'))).toEqual([]);
  });
  it('arte na folha inteira e título enorme sobre um círculo são de propósito; letra miúda na borda do círculo, não', () => {
    const encosta = (blocos: Bloco[], ...textos: TextoNaPagina[]) => revisar(doc(blocos), [folha(1, textos)], {}).melhorar.filter((t) => t.includes('encosta'));
    const arte: Bloco = { tipo: 'codigo', id: 'a', r: 'plot(1)', moldura: m(0, 0, 210, 297) }, meia: Bloco = { ...arte, moldura: m(0, 0, 210, 150) };
    const nome = texto('t', 'Instituto Fictício', undefined, m(10, 10)), tocado = escrito('Instituto Fictício', { encostado: true });
    expect(encosta([arte, nome], tocado)).toEqual([]);
    expect(encosta([meia, nome], tocado)).toHaveLength(1);
    const circulo: Bloco = { tipo: 'forma', id: 'c', forma: 'oval', moldura: m(34, 62, 166, 166) };
    const mes = texto('t', 'Março', undefined, m(5, 142, 204, 60)), noMes = (corpo: number) => escrito('Março', { encostado: true, corpo });
    expect(encosta([circulo, mes], noMes(200))).toEqual([]);
    expect(encosta([circulo, mes], noMes(12))).toHaveLength(1);
    expect(encosta([mes, circulo], noMes(200))).toHaveLength(1);
  });
  it('negrito em fonte sem negrito e blocos quase alinhados', () => {
    const r = revisar(doc([texto('b1', 'a', { fonte: 'Newsreader Display', negrito: true }), texto('b2', 'b', undefined, m(19.5, 90)), texto('b3', 'c', undefined, m(66, 90))]), [], {});
    expect(r.corrigir).toEqual([expect.stringMatching(/^Bloco b1: a fonte Newsreader Display não tem negrito/)]);
    expect(r.melhorar).toEqual([expect.stringContaining('18,0 e 19,5 mm')]);
  });
});

describe('a folha pronta', () => {
  const p = doc([texto('b1', 'Meta do ano'), texto('b2', 'Vendas')]), ver = (...f: FolhaMedida[]) => revisar(p, f, {});
  it('letra pequena e contraste baixo, com o bloco do texto', () => {
    const { corrigir } = ver(folha(2, [escrito('Meta do ano', { corpo: 5.5 }), escrito('Vendas', { y: 60, contraste: 2.1 }), escrito('Título', { y: 90, corpo: 40, contraste: 3.2 })]));
    expect(corrigir).toEqual([expect.stringMatching(/^Página 2: letra menor que 7 pontos em "Meta do ano" \(b1\), com 5,5/), expect.stringMatching(/^Página 2: pouco contraste em "Vendas" \(b2\), com 2,1/)]);
  });
  it('uma marca d’água não é texto para ler, nem em cima de outro', () => {
    expect(ver(folha(1, [escrito('2026', { corpo: 160, altura: 60, largura: 150, contraste: 1.2 }), escrito('Vendas')])).corrigir).toEqual([]);
  });
  it('um texto em cima do outro, e não um embaixo do outro', () => {
    expect(ver(folha(1, [escrito('Vendas'), escrito('Meta do ano', { x: 30, y: 21 })])).corrigir).toEqual(['Página 1: um texto em cima do outro: "Vendas" (b2) e "Meta do ano" (b1).']);
    expect(ver(folha(1, [escrito('Vendas'), escrito('Meta do ano', { y: 24.1 }), escrito('lado', { girado: true })])).corrigir).toEqual([]);
  });
  it('um desenho encostado na letra é uma melhoria, com o bloco do texto', () => {
    expect(ver(folha(2, [escrito('Vendas', { encostado: true }), escrito('Meta do ano', { y: 60 })]))).toEqual({ corrigir: [], melhorar: [expect.stringMatching(/^Página 2: um desenho encosta na letra em "Vendas" \(b2\)\./)] });
  });
  it('página que acaba no meio, menos a abertura', () => {
    const meio = { de: 110, ate: 297 };
    expect(ver(folha(1, [], meio), folha(2, [])).melhorar).toEqual([]);
    expect(ver(folha(1, []), folha(2, [], meio)).melhorar).toEqual([expect.stringContaining('Página 2: 63% da altura está vazia')]);
  });
  it('fontes demais, sem contar a de código', () => {
    const de = (...f: string[]) => ver(folha(1, f.map((familia, i) => escrito('t' + i, { familia, y: 20 + i * 10 })))).melhorar;
    expect(de('Inter', 'Lora', 'Oswald', 'JetBrainsMono')).toEqual([]);
    expect(de('Inter', 'Lora', 'Oswald', 'Poppins')).toEqual([expect.stringContaining('usam 4 fontes')]);
  });
  it('corte: diz uma vez só, pelo texto que se perde', () => {
    const c = revisar(p, [], { b1: { altura: 60, escondido: 'Meta do ano' }, b2: { altura: 60 } }).corrigir;
    expect(c).toEqual([expect.stringMatching(/^Bloco b2: o conteúdo é mais alto/), expect.stringMatching(/^Bloco b1: "Meta do ano" sai cortado/)]);
    expect(revisar(p, [], { b1: { altura: 10, passa: 'Meta' } }).corrigir).toEqual([expect.stringMatching(/^Bloco b1: "Meta" sai do bloco/)]);
  });
});
