// @vitest-environment jsdom
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { localizarR } from '../../app/ambiente';
import { criarControle } from '../../app/controle';
import { limpar } from '../../app/filtro';
import { criarPdf } from '../../app/gerar-pdf';
import { arvoreParaWord } from '../../app/para-word';
import { criarDisco } from '../../app/projetos';
import { validar } from '../../app/validacao';
import { enderecoDeArquivo, type EventoDoPdf, type Resposta } from '../../nucleo/contrato';
import type { BlocoItem, ElementoDeFuncao, ResultadoDeBloco } from '../../nucleo/tipos';
import { projeto } from '../nucleo/base';

const r = await localizarR();
const item = (codigo: string, mais: Partial<BlocoItem> = {}): BlocoItem => ({ tipo: 'item', id: 'i1', modelo: 'x', rotulo: 'Meu item', r: codigo, valores: {}, ...mais });
const valor = <T,>(x: Resposta<T>) => { if (!x.ok) throw Error(x.mensagem + ' ' + x.detalhes); return x.valor; };
const bytes = (t: string) => new TextEncoder().encode(t);
async function novo() {
  const dados = await realpath(await mkdtemp(join(tmpdir(), 'rdarter-')));
  let saida: string | null = null;
  const disco = await criarDisco({
    dados: join(dados, 'app'), documentos: dados, ajudantes: await readFile('r/ajudantes.R', 'utf8'), lixeira: async () => {}, abrirPasta: async () => {}, escolher: async () => [], limpar: async t => limpar(t),
    separar: async html => ({ html, titulo: null, css: '' }), escolherSaida: async () => saida,
  });
  return { ...disco, dados, salvarEm: (c: string | null) => { saida = c; } };
}

describe('arquivo do item', () => {
  it('um .R comum entra marcado para conferir, e o exportado volta igual', async () => {
    const d = await novo(), codigo = '# Faz um quadrado\nquadrado <- function(lado = 3) plot(lado)';
    const { importados, falhas } = valor(await d.elemento.importar([{ nome: 'q.R', dados: bytes(codigo) }, { nome: 'nada.r', dados: bytes('x <- 1') }]));
    expect(importados).toEqual([expect.objectContaining({ tipo: 'funcao', nome: 'quadrado', rotulo: 'Quadrado', r: codigo, conferir: true })]);
    expect(falhas).toEqual([{ arquivo: 'nada.r', motivo: 'Não encontrei uma função neste arquivo.' }]);
    const { conferir: _, ...confiado } = importados[0] as ElementoDeFuncao;
    valor(await d.elemento.salvar({ ...confiado, rotulo: 'Quadrado azul', icone: 'forma' }));
    expect(valor(await d.elemento.exportar('quadrado'))).toBeNull();
    d.salvarEm(join(d.dados, 'Quadrado azul.R'));
    const { arquivo } = valor(await d.elemento.exportar('quadrado'))!, escrito = await readFile(arquivo, 'utf8');
    expect(escrito).toBe(`# Item do RDarter: Quadrado azul\n# Ícone: forma\n${codigo}\n`);
    const volta = valor(await d.elemento.importar([{ nome: 'a.R', dados: bytes(escrito) }])).importados[0];
    expect(volta).toMatchObject({ rotulo: 'Quadrado azul', icone: 'forma', r: codigo, conferir: true });
  });
  it('só item pode ser exportado', async () => {
    const d = await novo(), [e] = valor(await d.elemento.listar());
    expect(await d.elemento.exportar(e!.nome)).toMatchObject({ ok: false });
  });
});

it('projeto de fora com um item só abre depois da confirmação', async () => {
  const d = await novo(), pasta = join(d.dados, 'de-fora');
  await mkdir(pasta);
  await writeFile(join(pasta, 'projeto.json'), JSON.stringify(projeto(item('f <- function() system("x")'))));
  const arquivo = join(pasta, 'projeto.json');
  expect(valor(await d.projeto.abrirArquivo(arquivo, 'perguntar'))).toMatchObject({ situacao: 'precisa-confirmar', blocosR: 1 });
  expect(valor(await d.projeto.abrirArquivo(arquivo, 'sem-rodar'))).toMatchObject({ situacao: 'aberto', aberto: { semRodar: true } });
});

it('o resultado guardado volta ao abrir, e não vale para outro ajuste', async () => {
  const d = await novo(), i = item('f <- function(cor = "#111111") plot(1)'), p = projeto(i), { pasta } = valor(await d.projeto.criar(p));
  await mkdir(join(pasta, '.rdarter/figuras'), { recursive: true });
  await writeFile(join(pasta, '.rdarter/figuras/i1-1.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  const feito: ResultadoDeBloco = { status: 'ok', saida: [], avisos: [], erros: [], partes: [{ tipo: 'texto', paragrafos: ['oi'] }], graficos: [enderecoDeArquivo(pasta, '.rdarter/figuras/i1-1.svg')] };
  await d.guardarResultados(pasta, p, { i1: feito });
  expect((await d.lerResultados(pasta, p))['i1']).toMatchObject({ partes: feito.partes, graficos: [expect.stringContaining('i1-1.svg')] });
  expect(await d.lerResultados(pasta, projeto({ ...i, valores: { cor: '#222222' } }))).toEqual({});
});

it('a ponte só aceita um item bem formado na tela de criação', () => {
  const f = 'f <- function() 1';
  expect(validar('r:experimentar', [item(f)])).toBe(true);
  for (const ruim of [null, { tipo: 'codigo', id: 'a', r: '1' }, { ...item(f), id: '../x' }, { ...item(f), valores: { a: {} } }]) expect(validar('r:experimentar', [ruim])).toBe(false);
  expect([validar('elemento:exportar', ['ondas']), validar('elemento:exportar', ['../ondas'])]).toEqual([true, false]);
});

it('o HTML de um item é limpo na prévia e no arquivo final', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'pdf-')), eventos: EventoDoPdf[] = [], cru = '<b onclick="x()">oi</b><script>perigo</script>';
  await mkdir(join(pasta, '.rdarter'));
  const dados = JSON.stringify({ rotulo: 'Meu item', partes: [{ tipo: 'html', html: cru, css: '' }], graficos: [] }).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const imprimir = vi.fn(async (_: string) => Buffer.from('/Type /Page\n'));
  const pdf = criarPdf({
    raiz: process.cwd(), elementos: async () => [], limpar: async t => limpar(t), imprimir, executar: async () => `<div class="bloco item" id="i1"><pre class="dados-do-item">${dados}</pre></div>`, autorizar: async () => {}, tempoLimite: async () => 10,
    programas: async () => ({ r: 'Rscript', pandoc: 'pandoc' }), emitir: e => { eventos.push(e); }, destinoPdf: async () => join(pasta, 'a.pdf'), abrir: async () => '', mostrar: () => {},
  });
  const p = projeto(item('f <- function() html("x")'));
  await pdf.previa(1, pasta, p, { i1: { status: 'ok', saida: [], avisos: [], erros: [], graficos: [], partes: [{ tipo: 'html', html: cru, css: '' }] } });
  await pdf.executar(2, pasta, p);
  expect(eventos.at(-1)?.tipo).toBe('pronto');
  expect(imprimir).toHaveBeenCalledTimes(2);
  for (const [html] of imprimir.mock.calls) {
    expect(html).toContain('<b>oi</b>');
    expect(html).not.toMatch(/onclick|perigo/);
  }
});

it('no Word, texto e tabela do item continuam editáveis, e o desenho vira figura', () => {
  const div = (classe: string, ...blocos: unknown[]) => ({ t: 'Div', c: [['', classe.split(' '), []], blocos] }), para = (t: string) => ({ t: 'Para', c: [{ t: 'Str', c: t }] });
  const arvore = { blocks: [div('pagina fluxo', div('bloco item', div('desenho figura', para('svg')), div('escrito', para('Olá')), div('figura', para('caixa'))), div('bloco elemento', para('e')))] };
  const texto = JSON.stringify(arvoreParaWord(arvore, projeto(item('f <- function() 1')), [], ['/1.png', '/2.png', '/3.png'].map(arquivo => ({ arquivo, larguraMm: 170, alturaMm: 50 }))));
  expect(texto).toContain('Olá');
  expect(texto).not.toMatch(/"svg"|"caixa"/);
  expect(['/1.png', '/2.png', '/3.png'].map(a => texto.indexOf(a) > 0)).toEqual([true, true, true]);
});

describe.skipIf(!r)('tela Criar item, com o R de verdade', () => {
  it('roda fora do documento, e o pedido novo toma o lugar do que espera', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'item-'));
    await mkdir(join(pasta, '.rdarter/figuras'), { recursive: true });
    const c = criarControle({
      autorizar: async () => {}, emitir: vi.fn(), situacao: () => {}, instalar: vi.fn(), servidor: resolve('r/servidor.R'), versao: '1', salvo: async () => null, definirR: vi.fn(), escolher: async () => null,
      tempo: async () => 10, localizar: async () => r, guardar: vi.fn(), ler: async () => ({}), lugarDeExperimentar: async () => pasta,
    });
    const tentar = (x: string) => c.r.experimentar(item(`f <- function() ${x}`)), primeira = tentar('"a"');
    await new Promise(f => setTimeout(f, 50));
    const [um, dois, tres] = await Promise.all([primeira, tentar('"b"'), tentar('stop("não deu")')]);
    expect(um).toMatchObject({ ok: true, valor: { partes: [{ tipo: 'texto', paragrafos: ['a'] }] } });
    expect(dois).toMatchObject({ ok: false, codigo: 'cancelado' });
    expect(tres).toMatchObject({ ok: true, valor: { status: 'erro', erros: [{ mensagem: 'não deu' }] } });
    expect(await c.r.experimentar(item('f <- function() plot(1)'))).toMatchObject({ ok: true, valor: { graficos: [expect.stringContaining('.svg')] } });
    await c.encerrar();
  }, 60000);
});
