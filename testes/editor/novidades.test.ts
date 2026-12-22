// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pintarFolha, semCorPropria } from '../../editor/cor/origem';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { adicionarPagina, inserirDaPaleta } from '../../editor/estado/acoes';
import { desfazer, refazer } from '../../editor/estado/documento';
import { definirDesenhista, mudarFolhas, usarFolhas } from '../../editor/estado/folhas';
import { importarFonte } from '../../editor/estado/fontes';
import { clicarNoAviso, responder, selecionar, usarInterface } from '../../editor/estado/interface';
import { excluirModelo, salvarPaginaComoModelo, usarModelo, usarModelos } from '../../editor/estado/modelos-de-pagina';
import { gerarArquivo, gerarPdf } from '../../editor/estado/navegacao';
import { escolherPastaDoArquivo, mudarDestino, receberPdf } from '../../editor/estado/pdf';
import { limparTexto } from '../../editor/blocos/html-do-texto';
import { empacotar } from '../../nucleo/folhas';
import type { Bloco, BlocoFolhas } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { doc, passar, preparar, projeto } from './base';

let ponte: PonteDeMemoria;
const ui = () => usarInterface.getState(), aviso = () => ui().aviso?.texto;
const desenhado = vi.fn(async () => ({ largura: 8, altura: 8, pontos: empacotar(new Uint8Array(64).fill(1)) }));
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); desenhado.mockClear(); definirDesenhista(desenhado); usarModelos.setState({ modelos: [], inserindo: null }); });
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); definirDesenhista(null); });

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

describe('folhas', () => {
  const folhas = () => projeto().secoes.flatMap(s => s.blocos).find((b): b is BlocoFolhas => b.tipo === 'folhas');
  it('entram já desenhadas, em um passo só, e só em página livre', async () => {
    selecionar([], projeto().secoes[0]!.id);
    inserirDaPaleta('folhas'); await passar(5);
    expect(aviso()).toBe('Folhas só existem em páginas livres');
    adicionarPagina('livre');
    inserirDaPaleta('folhas'); await passar(5);
    expect(folhas()?.desenho).toBeTruthy();
    expect(validarProjeto(projeto()).ok).toBe(true);
    desfazer(); expect(folhas()).toBeUndefined();
    refazer(); expect(folhas()?.desenho).toBeTruthy();
  });
  it('o controle deslizante desenha uma vez, com o último valor', async () => {
    adicionarPagina('livre'); inserirDaPaleta('folhas'); await passar(5);
    const { id } = folhas()!; desenhado.mockClear();
    for (const topo of [0.2, 0.3, 0.4]) void mudarFolhas(id, { topo }, 'topo');
    expect(usarFolhas.getState().pendente?.mudanca).toEqual({ topo: 0.4 });
    await passar(300);
    expect(desenhado).toHaveBeenCalledTimes(1);
    expect(folhas()!.topo).toBe(0.4);
  });
  it('sem o desenho, o documento fica como estava', async () => {
    adicionarPagina('livre'); inserirDaPaleta('folhas'); await passar(5);
    const antes = folhas()!;
    desenhado.mockRejectedValueOnce(Error('sem memória'));
    await mudarFolhas(antes.id, { semente: 5 });
    expect(folhas()).toBe(antes);
    expect(aviso()).toBe('Não consegui desenhar as folhas');
  });
});

describe('modelos de página', () => {
  it('salva, usa com outra semente e exclui com desfazer', async () => {
    adicionarPagina('livre'); inserirDaPaleta('folhas'); await passar(5);
    const pagina = projeto().secoes.at(-1)!, semente = (pagina.blocos[0] as BlocoFolhas).semente;
    salvarPaginaComoModelo(pagina.id);
    responder('sim', { nome: 'Minha capa' }); await passar(5);
    const [m] = usarModelos.getState().modelos;
    expect(m).toMatchObject({ rotulo: 'Minha capa' });
    const passos = doc().passado.length;
    await usarModelo(m!, 0, false);
    const nova = projeto().secoes[0]!, b = nova.blocos[0] as BlocoFolhas;
    expect(b.semente).not.toBe(semente);
    expect(b.desenho).toBeTruthy();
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
