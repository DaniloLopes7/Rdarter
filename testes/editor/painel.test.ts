// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { carregarBiblioteca, usarBiblioteca } from '../../editor/estado/biblioteca';
import { mudarDocumento } from '../../editor/estado/documento';
import { selecionar } from '../../editor/estado/interface';
import { Painel } from '../../editor/painel/Painel';
import { acharBloco } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco } from '../../nucleo/tipos';
import { preparar, projeto } from './base';

let raiz: Root, caixa: HTMLElement;
const botao = (nome: string) => [...caixa.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === nome);
const clicar = (nome: string) => act(() => botao(nome)!.click());
const bloco = (id: string) => acharBloco(projeto(), id)!.bloco;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await preparar();
  await carregarBiblioteca();
  caixa = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(caixa);
  act(() => raiz.render(createElement(Painel)));
});
afterEach(() => { act(() => raiz.unmount()); caixa.remove(); });

describe('elemento diferente da biblioteca', () => {
  const nome = 'Atualizar com o da biblioteca';
  it('o botão aparece só quando a cópia difere, e some depois de atualizar', () => {
    const b = bloco('b4'), modelo = usarBiblioteca.getState().elementos.find(e => b.tipo === 'elemento' && e.nome === b.modelo)!;
    if (modelo.tipo !== 'html') throw new Error('esperava um elemento em HTML');
    const comCopia = (css: string) => act(() => mudarDocumento(p => trocarBloco(p, 'b4', q => ({ ...q, copia: { html: modelo.html, css } } as Bloco))));
    act(() => selecionar(['b4']));
    comCopia(modelo.css);
    expect(botao(nome)).toBeUndefined();
    comCopia(`${modelo.css}\np { color: red; }`);
    expect(botao(nome)).toBeDefined();
    clicar(nome);
    expect(botao(nome)).toBeUndefined();
    expect(bloco('b4')).toMatchObject({ copia: { css: modelo.css } });
  });
});

describe('painel', () => {
  it('sem seleção mostra o documento; o X volta para ele', () => {
    expect(caixa.textContent).toContain('Estrutura');
    act(() => selecionar(['b8']));
    expect(caixa.textContent).toContain('Bloco 8 de 15');
    clicar('Fechar e ver o documento');
    expect(caixa.textContent).toContain('Estrutura');
  });
  it('desligar Executar guarda no bloco e ligar volta ao começo', () => {
    act(() => selecionar(['b7']));
    clicar('Executar');
    expect(bloco('b7')).toMatchObject({ executar: false });
    clicar('Executar');
    expect(bloco('b7')).toMatchObject({ executar: true });
  });
  it('Cantos arredonda a imagem', () => {
    act(() => { mudarDocumento(p => trocarBloco(p, 'b2', (b): Bloco => ({ tipo: 'imagem', id: b.id, arquivo: 'imagens/a.png', descricao: '' }))); selecionar(['b2']); });
    const controle = () => caixa.querySelector<HTMLInputElement>('input[aria-label="Cantos"]')!;
    expect(controle().value).toBe('10');
    act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(controle(), '32'); controle().dispatchEvent(new Event('input', { bubbles: true })); });
    expect(bloco('b2')).toMatchObject({ cantos: 32 });
    expect(controle().getAttribute('aria-valuetext')).toBe('32 px');
  });
  it('sem trecho marcado, Itálico vale para o bloco todo', () => {
    act(() => selecionar(['b2']));
    clicar('Itálico');
    expect(bloco('b2').estilo).toMatchObject({ italico: true });
  });
});
