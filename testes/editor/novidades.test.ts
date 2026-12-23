// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pintarFolha, semCorPropria } from '../../editor/cor/origem';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { adicionarPagina, inserirElemento } from '../../editor/estado/acoes';
import { desfazer } from '../../editor/estado/documento';
import { importarFonte } from '../../editor/estado/fontes';
import { clicarNoAviso, responder, usarInterface } from '../../editor/estado/interface';
import { excluirModelo, salvarPaginaComoModelo, usarModelo, usarModelos } from '../../editor/estado/modelos-de-pagina';
import { gerarArquivo, gerarPdf } from '../../editor/estado/navegacao';
import { escolherPastaDoArquivo, mudarDestino, receberPdf } from '../../editor/estado/pdf';
import { limparTexto } from '../../editor/blocos/html-do-texto';
import type { Bloco, BlocoItem, ElementoDeFuncao } from '../../nucleo/tipos';
import { doc, passar, preparar, projeto } from './base';

let ponte: PonteDeMemoria;
const ui = () => usarInterface.getState();
const ondas: ElementoDeFuncao = { formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: 'ondas', rotulo: 'Ondas', icone: 'grafico', r: 'ondas <- function(cor = "#1f5fbf", sorteio = 1L) plot(1)' };
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); usarModelos.setState({ modelos: [], inserindo: null }); });
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); });

describe('redefinir a cor', () => {
  const b: Bloco = { tipo: 'texto', id: 'a', html: '<p>x</p>', estilo: { tema: 'azul', fundo: 'linear-gradient(90deg, #000000 0%, #222222 100%)', cor: '#ffffff', negrito: true } };
  it('tira o gradiente e o texto branco que só servia para ele', () => expect(semCorPropria(b, 'fundo').estilo).toEqual({ tema: 'azul', negrito: true }));
  it('mantém a cor do texto que continua legível', () => expect(semCorPropria({ ...b, estilo: { ...b.estilo, cor: '#400000' } }, 'fundo').estilo?.cor).toBe('#400000'));
  it('a cor do texto volta sem mexer no fundo', () => expect(semCorPropria(b, 'texto').estilo).toEqual({ tema: 'azul', negrito: true, fundo: b.estilo!.fundo }));
});
it('a cor da folha vale para o documento ou para uma página, e some ao redefinir', () => {
  const p = projeto(), tudo = pintarFolha(p, undefined, '#f7f7f5'), uma = pintarFolha(tudo, p.secoes[1]!.id, '#102030');
  expect([uma.pagina.fundo, uma.secoes[0]!.fundo, uma.secoes[1]!.fundo]).toEqual(['#f7f7f5', undefined, '#102030']);
  expect(pintarFolha(pintarFolha(uma, p.secoes[1]!.id, null), undefined, null)).toEqual(p);
});

describe('modelos de página', () => {
  it('salva, usa com outro sorteio e exclui com desfazer', async () => {
    adicionarPagina('livre'); inserirElemento(ondas); await passar(5);
    const pagina = projeto().secoes.at(-1)!;
    salvarPaginaComoModelo(pagina.id);
    responder('sim', { nome: 'Minha capa' }); await passar(5);
    const [m] = usarModelos.getState().modelos;
    expect(m).toMatchObject({ rotulo: 'Minha capa' });
    const passos = doc().passado.length;
    await usarModelo(m!, 0);
    const nova = projeto().secoes[0]!, b = nova.blocos[0] as BlocoItem;
    expect(b.valores['sorteio']).toEqual(expect.any(Number));
    expect((pagina.blocos[0] as BlocoItem).valores).toEqual({});
    expect(b.id).not.toBe(pagina.blocos[0]!.id);
    expect(doc().passado).toHaveLength(passos + 1);
    excluirModelo(m!.nome);
    expect(usarModelos.getState().modelos).toHaveLength(0);
    clicarNoAviso();
    expect(usarModelos.getState().modelos).toHaveLength(1);
    excluirModelo(m!.nome); await passar(8000);
    expect(await ponte.modelo.listar()).toEqual({ ok: true, valor: [] });
  });
});

it('a fonte importada entra no projeto e o desfazer tira', async () => {
  expect(await importarFonte()).toBe(null);
  ponte.fingir.escolherFonte({ nome: 'Minha', arquivo: 'fontes/minha.ttf', peso: 400, italico: false });
  expect(await importarFonte()).toBe('Minha');
  expect(projeto().fontes).toHaveLength(1);
  desfazer();
  expect(projeto().fontes).toBeUndefined();
});

describe('salvar o documento', () => {
  it('avisa antes de trocar um arquivo e guarda a pasta escolhida', async () => {
    ponte.pdf.aoAvancar(receberPdf);
    ponte.fingir.jaExiste('Notas.html');
    gerarPdf(); await passar(20);
    mudarDestino({ nome: 'Notas', tipo: 'html' });
    await escolherPastaDoArquivo();
    gerarArquivo(); await passar(20);
    expect(ui().pdf).toMatchObject({ situacao: 'escolher', existe: expect.stringContaining('Notas.html'), destino: { pastaCurta: 'Área de Trabalho' } });
    // Mudar o nome desfaz a confirmação: o próximo clique não troca um arquivo que a pessoa não viu.
    mudarDestino({ nome: 'Notas 2' });
    expect(ui().pdf?.existe).toBeUndefined();
    mudarDestino({ nome: 'Notas' });
    gerarArquivo(); await passar(20);
    gerarArquivo(); await passar(5);
    expect(ui().pdf?.situacao).toBe('gerando');
  });
});
it('o código no meio do texto passa pela limpeza', () => expect(limparTexto('<p>Use <code onclick="x()">c()</code></p>')).toBe('<p>Use <code>c()</code></p>'));
