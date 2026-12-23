// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { ligarAtalhos } from '../../editor/atalhos';
import { duplicarBlocos, excluirBlocos, excluirDaBiblioteca, inserir, inserirDaPaleta, criadorDe, moverUmLugar, removerPagina, salvarBlocoComoElemento, salvarElementoEmEdicao, editarElemento } from '../../editor/estado/acoes';
import { carregarBiblioteca, usarBiblioteca } from '../../editor/estado/biblioteca';
import { desfazer } from '../../editor/estado/documento';
import { avisar, clicarNoAviso, responder, selecionar, usarInterface } from '../../editor/estado/interface';
import { abrirProjeto, gerarArquivo, gerarPdf, irPara } from '../../editor/estado/navegacao';
import { receberPdf } from '../../editor/estado/pdf';
import { desfazerRascunho, mudarRascunho, usarRascunho } from '../../editor/estado/rascunho';
import { acharBloco, todosOsBlocos } from '../../nucleo/blocos';
import { doc, PAINEL, passar, preparar, projeto } from './base';

let ponte: PonteDeMemoria;
const ui = () => usarInterface.getState(), ids = (secao = 0) => projeto().secoes[secao]!.blocos.map(b => b.id);
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); await carregarBiblioteca(); });
// Termina a gravação em curso: ela é compartilhada pelo módulo e seguraria o teste seguinte.
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); });

describe('blocos', () => {
  it('insere depois do selecionado, ou no fim da última página', () => {
    selecionar(['b2']);
    const novo = inserir(criadorDe('texto'))!;
    expect(ids().slice(0, 3)).toEqual(['b1', 'b2', novo]);
    expect(ui().selecao).toEqual([novo]);
    selecionar([], null);
    const ultimo = inserir(criadorDe('texto'))!;
    expect(ids(1).at(-1)).toBe(ultimo);
  });
  it('nunca repete um id, nem o de um bloco excluído', () => {
    const a = inserir(criadorDe('codigo'))!;
    excluirBlocos([a]);
    expect(inserir(criadorDe('codigo'))).not.toBe(a);
  });
  it('desfazer uma inserção tira o bloco da seleção', () => {
    inserir(criadorDe('texto'));
    desfazer();
    expect(ui().selecao).toEqual([]);
  });
  it('excluir pode ser desfeito pelo aviso', () => {
    excluirBlocos(['b1']);
    expect(ui().aviso?.texto).toBe('Bloco excluído');
    clicarNoAviso();
    expect(ids()[0]).toBe('b1');
  });
  it('forma em página em fluxo não entra e oferece uma página livre', () => {
    inserirDaPaleta('forma');
    expect(ui().aviso).toMatchObject({ texto: 'Formas só existem em páginas livres', botao: 'Criar página livre' });
    expect(doc().passado).toHaveLength(0);
    clicarNoAviso();
    expect(projeto().secoes.at(-1)?.modo).toBe('livre');
  });
  it('quebra separa a página depois do bloco, e juntar desfaz', () => {
    selecionar(['b3']);
    inserirDaPaleta('quebra');
    expect(projeto().secoes.map(s => s.blocos.length)).toEqual([3, 7, 5]);
    removerPagina(projeto().secoes[1]!.id);
    expect(projeto().secoes.map(s => s.blocos.length)).toEqual([10, 5]);
  });
  it('move um lugar e passa para a página vizinha', () => {
    moverUmLugar('b1', 1);
    expect(ids().slice(0, 2)).toEqual(['b2', 'b1']);
    moverUmLugar('b10', 1);
    expect(ids(1)[0]).toBe('b10');
    moverUmLugar('b10', -1);
    expect(ids().at(-1)).toBe('b10');
  });
  it('solto na página livre, fica com o centro no ponto e dentro da folha', async () => {
    const abrindo = abrirProjeto(PAINEL); await passar(20); await abrindo;
    const meio = inserir(criadorDe('codigo'), { secao: 'd1', x: 105, y: 150 })!, m = acharBloco(projeto(), meio)!.bloco.moldura!;
    expect(m.x + m.largura / 2).toBeCloseTo(105, 0);
    const canto = inserir(criadorDe('codigo'), { secao: 'd1', x: 0, y: 0 })!;
    expect(acharBloco(projeto(), canto)!.bloco.moldura).toMatchObject({ x: 0, y: 0 });
  });
  it('duplicar vários cria um passo só', () => {
    duplicarBlocos(['b1', 'b2']);
    expect(ids()).toHaveLength(12);
    expect(new Set(todosOsBlocos(projeto()).map(b => b.id)).size).toBe(17);
    desfazer();
    expect(ids()).toHaveLength(10);
  });
});

describe('avisos e perguntas', () => {
  it('o aviso sai em 7 s', async () => {
    avisar('Oi', 'Fechar');
    await passar(6900); expect(ui().aviso).not.toBeNull();
    await passar(200); expect(ui().aviso).toBeNull();
  });
  it('um aviso novo encerra o prazo do anterior, e o clique não', () => {
    const expirar = vi.fn();
    avisar('A', 'Desfazer', () => {}, expirar);
    avisar('B', 'Fechar');
    expect(expirar).toHaveBeenCalledTimes(1);
    avisar('C', 'Desfazer', () => {}, expirar);
    clicarNoAviso();
    expect(expirar).toHaveBeenCalledTimes(1);
  });
});

describe('elementos', () => {
  it('excluir só chega ao disco depois do prazo do Desfazer', async () => {
    const excluir = vi.spyOn(ponte.elemento, 'excluir'), { nome } = usarBiblioteca.getState().elementos[0]!, antes = usarBiblioteca.getState().elementos;
    excluirDaBiblioteca(nome);
    clicarNoAviso();
    expect(usarBiblioteca.getState().elementos).toEqual(antes);
    excluirDaBiblioteca(nome);
    await passar(7100);
    expect(excluir).toHaveBeenCalledExactlyOnceWith(nome);
  });
  it('sair com mudanças pergunta; salvar atualiza as cópias do documento aberto', async () => {
    const usado = todosOsBlocos(projeto()).find(b => b.tipo === 'elemento')!, nome = usado.tipo === 'elemento' ? usado.modelo : '';
    editarElemento(nome);
    expect(ui().tela).toBe('criar-elemento');
    mudarRascunho(r => ({ css: `${r.css}\n/* x */` }));
    irPara('montar');
    expect(ui().tela).toBe('criar-elemento');
    expect(ui().pergunta?.titulo).toBe('Sair sem salvar?');
    responder('nao');
    await salvarElementoEmEdicao();
    expect(usarRascunho.getState().sujo).toBe(false);
    const b = acharBloco(projeto(), usado.id)!.bloco;
    expect(b.tipo === 'elemento' && b.copia?.css).toContain('/* x */');
    irPara('montar');
    expect(ui().tela).toBe('montar');
  });
  it('o rascunho tem histórico próprio', () => {
    editarElemento(usarBiblioteca.getState().elementos[1]!.nome);
    mudarRascunho({ rotulo: 'A' }, 'rotulo'); mudarRascunho({ rotulo: 'AB' }, 'rotulo');
    expect(usarRascunho.getState().passado).toHaveLength(1);
    desfazerRascunho();
    expect(usarRascunho.getState().rascunho.rotulo).toBe('Cartão de indicador');
    expect(doc().passado).toHaveLength(0);
  });
  it('salva um bloco comum na biblioteca', async () => {
    await salvarBlocoComoElemento('b7');
    expect(usarBiblioteca.getState().elementos.at(-1)).toMatchObject({ tipo: 'bloco', bloco: { tipo: 'codigo' } });
    expect(ui().aviso?.texto).toBe('Elemento salvo em Meus elementos');
  });
});

describe('PDF e projeto desconhecido', () => {
  it('mostra o bloco que impediu o PDF', async () => {
    ponte.pdf.aoAvancar(receberPdf);
    gerarPdf();
    await passar(20);
    expect(ui().pdf).toMatchObject({ situacao: 'escolher', destino: { nome: 'Relatório de vendas', tipo: 'pdf' } });
    gerarArquivo();
    await passar(100);
    expect(ui().pdf).toMatchObject({ situacao: 'erro', etapa: 2, bloco: 'b8' });
  });
  it.each([['sim', false], ['outra', true]] as const)('a resposta "%s" abre com semRodar = %s', async (resposta, semRodar) => {
    ponte.fingir.desconhecido(PAINEL);
    const abrindo = abrirProjeto(PAINEL); await passar(20);
    expect(ui().pergunta?.titulo).toBe('Você confia neste projeto?');
    responder(resposta);
    await passar(20);
    expect(await abrindo).toBe(true);
    expect(doc()).toMatchObject({ pasta: PAINEL, semRodar });
  });
});

describe('atalhos', () => {
  let desligar: () => void;
  beforeEach(() => { desligar = ligarAtalhos(); });
  afterEach(() => { desligar(); document.body.replaceChildren(); });
  const teclar = (key: string, o: KeyboardEventInit = {}, alvo: Element = document.body) => alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));

  it('Ctrl+D duplica, Ctrl+Z desfaz, Alt+↓ move e Delete exclui', () => {
    selecionar(['b1']);
    teclar('d', { ctrlKey: true }); expect(ids()).toHaveLength(11);
    teclar('z', { ctrlKey: true }); expect(ids()).toHaveLength(10);
    selecionar(['b1']);
    teclar('ArrowDown', { altKey: true }); expect(ids()[1]).toBe('b1');
    teclar('Delete'); expect(ids()).not.toContain('b1');
  });
  it('em um campo de texto, deixa o desfazer e o Delete do navegador', () => {
    selecionar(['b1']);
    const campo = document.body.appendChild(document.createElement('input'));
    expect(teclar('z', { ctrlKey: true }, campo)).toBe(true);
    teclar('Delete', {}, campo);
    expect(ids()).toContain('b1');
  });
  it('o Esc fecha uma coisa por vez', () => {
    selecionar(['b1']);
    usarInterface.setState({ menu: { tipo: 'bloco', id: 'b1' } });
    teclar('Escape'); expect(ui()).toMatchObject({ menu: null, selecao: ['b1'] });
    teclar('Escape'); expect(ui().selecao).toEqual([]);
  });
});
