// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ligarAtalhos } from '../../editor/atalhos';
import { excluirBlocos, inserirElemento } from '../../editor/estado/acoes';
import { carregarBiblioteca } from '../../editor/estado/biblioteca';
import { desfazer, mudarDocumento } from '../../editor/estado/documento';
import { avisar, responder, selecionar, usarInterface } from '../../editor/estado/interface';
import { textoDosCortes } from '../../editor/telas/Previa';
import { acharBloco } from '../../nucleo/blocos';
import { camposDoCodigo, nomeDeVariavel, preencherCodigo } from '../../nucleo/codigo-com-campos';
import type { AvisoDeCorte } from '../../nucleo/livre';
import type { ElementoDeBloco } from '../../nucleo/tipos';
import { doc, intitular, PAINEL, passar, preparar, projeto } from './base';

const ui = () => usarInterface.getState();
const tecla = (key: string, mais: KeyboardEventInit = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...mais }));
beforeEach(async () => { vi.useFakeTimers(); await preparar(); await carregarBiblioteca(); });
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); });

describe('o Desfazer do aviso', () => {
  it('sai da tela com Ctrl+Z, para não desfazer também a mudança anterior', () => {
    mudarDocumento(intitular('Antes'));
    excluirBlocos(['b1']);
    expect(ui().aviso?.texto).toBe('Bloco excluído');
    desfazer();
    expect(ui().aviso).toBeNull();
    expect(projeto().titulo).toBe('Antes');
  });
  it('sai da tela quando outra mudança vem depois', () => {
    excluirBlocos(['b1']);
    mudarDocumento(intitular('Depois'));
    expect(ui().aviso).toBeNull();
  });
  it('os outros avisos continuam', () => {
    avisar('Cópia criada', 'Fechar');
    mudarDocumento(intitular('Depois'));
    expect(ui().aviso?.texto).toBe('Cópia criada');
  });
});

it('Ctrl+Z e Ctrl+Shift+Z funcionam na Prévia', () => {
  const desligar = ligarAtalhos(), titulo = projeto().titulo;
  mudarDocumento(intitular('Outro'));
  usarInterface.setState({ tela: 'previa' });
  tecla('z', { ctrlKey: true });
  expect(projeto().titulo).toBe(titulo);
  tecla('z', { ctrlKey: true, shiftKey: true });
  expect(projeto().titulo).toBe('Outro');
  desligar();
});

it('o aviso de corte só diz o número da página quando ele é o do PDF', () => {
  const corte: AvisoDeCorte = { bloco: 'a', secao: 's', pagina: 2, tipo: 'nao-cabe' };
  expect(textoDosCortes([corte], true)).toBe('Na página 2, um bloco não cabe na moldura e vai sair cortado.');
  expect(textoDosCortes([corte], false)).toBe('Um bloco não cabe na moldura e vai sair cortado.');
});

it('] traz o bloco para a frente e [ leva para trás', async () => {
  await preparar(PAINEL);
  const { ligarAtalhosDaFolha } = await import('../../editor/livre/atalhos');
  const desligar = ligarAtalhos(), sair = ligarAtalhosDaFolha();
  const secao = projeto().secoes.find(s => s.modo === 'livre')!, id = secao.blocos[1]!.id;
  const camadas = () => acharBloco(projeto(), id)!.secao.blocos.map(b => [b.id, b.camada ?? 0] as const);
  const minha = () => camadas().find(([x]) => x === id)![1], outras = () => camadas().filter(([x]) => x !== id).map(([, c]) => c);
  selecionar([id], secao.id);
  tecla(']');
  expect(minha()).toBeGreaterThan(Math.max(...outras()));
  tecla('[');
  expect(minha()).toBeLessThan(Math.min(...outras()));
  sair(); desligar();
});

describe('elemento de código com campos', () => {
  const elemento: ElementoDeBloco = {
    formato: 'rdarter/elemento', versao: 2, nome: 'barras', rotulo: 'Barras', tipo: 'bloco',
    bloco: { id: 'x', tipo: 'codigo', r: 'barplot({{variavel}})\nmean({{ variavel }}, {{outra}})' },
  };
  it('acha cada campo uma vez, na ordem', () => expect(camposDoCodigo(elemento)).toEqual(['variavel', 'outra']));
  it('aceita só nome de variável', () => {
    for (const bom of ['vendas', 'média_2', '.x', 'a.b']) expect(nomeDeVariavel(bom), bom).toBe(true);
    for (const ruim of ['', '2x', '_a', '.2a', 'a b', 'system("id")', 'x)', 'a;b', 'if', 'TRUE', 'a\nb', 'x$y']) expect(nomeDeVariavel(ruim), ruim).toBe(false);
  });
  it('não troca campo por código', () => expect(() => preencherCodigo('f({{a}})', { a: 'x);q(' })).toThrow());
  it('pergunta antes de inserir e grava um bloco de código comum', async () => {
    const antes = projeto();
    inserirElemento(elemento);
    expect(projeto()).toBe(antes);
    expect(ui().pergunta?.campos?.map(c => c.rotulo)).toEqual(['Variável', 'Outra']);
    responder('sim', { variavel: 'vendas', outra: 'peso' });
    await passar(0);
    const bloco = acharBloco(projeto(), ui().selecao[0]!)!.bloco;
    expect(bloco).toMatchObject({ tipo: 'codigo', r: 'barplot(vendas)\nmean(vendas, peso)' });
    expect(doc().passado.length).toBe(1);
  });
  it('cancelar não insere nada', () => {
    const antes = projeto();
    inserirElemento(elemento);
    responder('nao');
    expect(projeto()).toBe(antes);
  });
});
