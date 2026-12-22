// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ligarAtalhos } from '../../editor/atalhos';
import { carregarBiblioteca } from '../../editor/estado/biblioteca';
import { desfazer, usarDocumento } from '../../editor/estado/documento';
import { editar, responder, selecionar, usarInterface } from '../../editor/estado/interface';
import { abrirProjeto } from '../../editor/estado/navegacao';
import { passarParaFluxo, passarParaLivre } from '../../editor/estado/acoes';
import { agruparBlocos, aumentarMoldura, colar, copiar, desagruparBlocos, levarParaPaginaEmFluxo, mudarMoldura, mover, recortar, travar } from '../../editor/livre/acoes';
import { ligarAtalhosDaFolha } from '../../editor/livre/atalhos';
import { espacoIgual } from '../../editor/livre/espacos';
import { apertarBloco, laco, puxarAlca, type Aperto } from '../../editor/livre/gestos';
import { usarGesto } from '../../editor/livre/gesto';
import { escalaQueCabe } from '../../editor/livre/medir';
import { acharBloco } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { PAINEL, preparar, projeto } from './base';

// O jsdom não tem este método, que o Chromium tem.
ShadowRoot.prototype.setHTMLUnsafe ??= function (this: ShadowRoot, html) { this.innerHTML = String(html); };

const FOLHA = 'd1', ui = () => usarInterface.getState(), passos = () => usarDocumento.getState().passado.length;
const bloco = (id: string): Bloco => acharBloco(projeto(), id)!.bloco, moldura = (id: string) => bloco(id).moldura!;
let folha: HTMLElement, desligar: (() => void)[] = [];

/** Uma folha de 210 × 297 px: um pixel vale um milímetro. */
beforeEach(async () => {
  vi.useFakeTimers();
  await preparar(); await carregarBiblioteca(); await abrirProjeto(PAINEL);
  document.body.innerHTML = `<div class="rd-corpo"><div data-folha="${FOLHA}" tabindex="-1"></div></div>`;
  folha = document.querySelector('[data-folha]')!;
  folha.getBoundingClientRect = () => new DOMRect(0, 0, 210, 297);
  document.querySelector('.rd-corpo')!.getBoundingClientRect = () => new DOMRect(0, -100, 210, 900);
  desligar = [ligarAtalhos(), ligarAtalhosDaFolha()];
});
afterEach(async () => { for (const f of desligar) f(); await vi.runAllTimersAsync(); vi.useRealTimers(); });

const em = (x: number, y: number, mais: Partial<Aperto> = {}): Aperto => ({ button: 0, clientX: x, clientY: y, shiftKey: false, altKey: false, stopPropagation: () => {}, ...mais });
const ponteiro = (tipo: string, x = 0, y = 0, mais: PointerEventInit = {}) => { dispatchEvent(new PointerEvent(tipo, { clientX: x, clientY: y, buttons: 1, ...mais })); vi.advanceTimersByTime(20); };
const tecla = (key: string, mais: KeyboardEventInit = {}) => folha.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...mais }));

describe('arrastar na folha', () => {
  it('menos de 3 px é clique: seleciona e não move', () => {
    const antes = projeto();
    apertarBloco(em(100, 150), 'd10', FOLHA); ponteiro('pointermove', 102, 150); ponteiro('pointerup');
    expect(projeto()).toBe(antes);
    expect(ui().selecao).toEqual(['d10']);
  });
  it('o arraste inteiro é um passo, e desfazer devolve o lugar', () => {
    const antes = moldura('d10'), n = passos();
    apertarBloco(em(100, 150), 'd10', FOLHA);
    for (const x of [105, 108, 111]) ponteiro('pointermove', x, 157, { ctrlKey: true });
    ponteiro('pointerup');
    expect(moldura('d10')).toMatchObject({ x: antes.x + 11, y: antes.y + 7 });
    expect(passos()).toBe(n + 1);
    desfazer();
    expect(moldura('d10')).toEqual(antes);
  });
  it('Esc devolve o bloco, não deixa passo e o mouse não recomeça o gesto', () => {
    const antes = moldura('d10'), n = passos();
    apertarBloco(em(100, 150), 'd10', FOLHA); ponteiro('pointermove', 120, 170);
    expect(moldura('d10')).not.toEqual(antes);
    tecla('Escape'); ponteiro('pointermove', 140, 190); ponteiro('pointerup');
    expect(moldura('d10')).toEqual(antes);
    expect(passos()).toBe(n);
    expect(usarGesto.getState().gesto).toBeNull();
  });
  it('Shift mantém a linha reta', () => {
    const antes = moldura('d10');
    selecionar(['d10'], FOLHA);
    apertarBloco(em(100, 150, { shiftKey: true }), 'd10', FOLHA); ponteiro('pointermove', 108, 153, { shiftKey: true, ctrlKey: true }); ponteiro('pointerup');
    expect(moldura('d10')).toMatchObject({ x: antes.x + 8, y: antes.y });
  });
  it('Alt leva uma cópia e deixa o original', () => {
    const antes = moldura('d10'), n = projeto().secoes[0]!.blocos.length;
    apertarBloco(em(100, 150, { altKey: true }), 'd10', FOLHA); ponteiro('pointermove', 80, 160, { ctrlKey: true, altKey: true }); ponteiro('pointerup');
    expect(projeto().secoes[0]!.blocos).toHaveLength(n + 1);
    expect(moldura('d10')).toEqual(antes);
    expect(ui().selecao).not.toContain('d10');
    expect(moldura(ui().selecao[0]!)).toMatchObject({ x: antes.x - 20, y: antes.y + 10 });
  });
  it('pelo menos 5 mm ficam na folha', () => {
    apertarBloco(em(100, 150), 'd10', FOLHA); ponteiro('pointermove', 900, 150, { ctrlKey: true }); ponteiro('pointerup');
    expect(moldura('d10').x).toBe(205);
  });
  it('a alça muda o tamanho sem mover o canto oposto', () => {
    const antes = moldura('d10');
    puxarAlca(em(192, 191), 'd10', FOLHA, { x: 1, y: 1 }); ponteiro('pointermove', 182, 171, { ctrlKey: true }); ponteiro('pointerup');
    expect(moldura('d10')).toMatchObject({ x: antes.x, y: antes.y, largura: antes.largura - 10, altura: antes.altura - 20 });
  });
  it('bloco travado não anda', () => {
    travar(['d10'], true);
    const antes = moldura('d10');
    apertarBloco(em(150, 150), 'd10', FOLHA); ponteiro('pointermove', 170, 170); ponteiro('pointerup');
    expect(moldura('d10')).toEqual(antes);
  });
  it('o laço pega o que toca, e Esc devolve a seleção de antes', () => {
    selecionar(['d10'], FOLHA);
    laco(em(200, 95), FOLHA); ponteiro('pointermove', 30, 80);
    expect([...ui().selecao].sort()).toEqual(['d5', 'd6', 'd7']);
    tecla('Escape');
    expect(ui().selecao).toEqual(['d10']);
  });
});

describe('teclado na folha', () => {
  beforeEach(() => selecionar(['d10'], FOLHA));
  it('setas andam 1, 10 e 0,1 mm e viram um passo só', () => {
    const antes = moldura('d10'), n = passos();
    tecla('ArrowRight'); tecla('ArrowDown', { shiftKey: true }); tecla('ArrowLeft', { altKey: true });
    expect(moldura('d10')).toMatchObject({ x: antes.x + 0.9, y: antes.y + 10 });
    expect(passos()).toBe(n + 1);
  });
  it('não age enquanto a pessoa escreve no bloco', () => {
    const antes = projeto();
    editar('d10'); tecla('Delete'); tecla('ArrowRight');
    expect(projeto()).toBe(antes);
  });
  it('seta em bloco travado avisa e oferece destravar', () => {
    travar(['d10'], true);
    const antes = moldura('d10');
    tecla('ArrowRight');
    expect(moldura('d10')).toEqual(antes);
    expect(ui().aviso).toMatchObject({ texto: 'Este bloco está travado' });
  });
});

describe('grupos, cópias e páginas', () => {
  it('dois grupos novos nunca ficam com o mesmo nome', () => {
    agruparBlocos(['d5', 'd6']); agruparBlocos(['d7', 'd10']);
    expect(bloco('d5').grupo).toBeTruthy();
    expect(bloco('d5').grupo).not.toBe(bloco('d7').grupo);
    desagruparBlocos(['d5', 'd6']);
    expect(bloco('d5').grupo).toBeUndefined();
    expect(bloco('d7').grupo).toBeTruthy();
  });
  it('colar o grupo cria outro grupo, 5 mm adiante, e a segunda colagem mais 5', () => {
    agruparBlocos(['d5', 'd6']); copiar(['d5', 'd6']); selecionar(['d5', 'd6'], FOLHA); colar();
    const copia = ui().selecao.map(bloco);
    expect(copia).toHaveLength(2);
    expect(copia[0]!.grupo).toBe(copia[1]!.grupo);
    expect(copia[0]!.grupo).not.toBe(bloco('d5').grupo);
    expect(copia[0]!.moldura!.x).toBe(moldura('d5').x + 5);
    colar();
    expect(moldura(ui().selecao[0]!).x).toBe(moldura('d5').x + 10);
  });
  it('recortar e colar devolve o bloco no mesmo lugar', () => {
    const antes = moldura('d10');
    recortar(['d10']); selecionar([], FOLHA); colar();
    expect(moldura(ui().selecao[0]!)).toEqual(antes);
  });
  it('mudar para o mesmo valor não cria passo', () => {
    const p = projeto(), n = passos();
    expect(mudarMoldura(p, 'd10', { x: moldura('d10').x })).toBe(p);
    mover(['d10'], 0, 0);
    expect(passos()).toBe(n);
  });
  it('levar para o fluxo tira a moldura, e desfazer devolve tudo', () => {
    const antes = projeto();
    levarParaPaginaEmFluxo('d10');
    expect(acharBloco(projeto(), 'd10')!.secao.modo).toBe('fluxo');
    expect(bloco('d10').moldura).toBeUndefined();
    desfazer();
    expect(projeto()).toEqual(antes);
  });
  it('trocar o modo nos dois sentidos se desfaz por inteiro', () => {
    const antes = projeto(), fluxo = antes.secoes.find(s => s.modo === 'fluxo')!;
    passarParaLivre(fluxo.id);
    expect(projeto().secoes.find(s => s.id === fluxo.id)!.modo).toBe('livre');
    desfazer();
    expect(projeto()).toEqual(antes);
    passarParaFluxo(FOLHA); responder('sim');
    expect(projeto().secoes[0]!.modo).toBe('fluxo');
    desfazer();
    expect(projeto()).toEqual(antes);
  });
});

describe('quando não cabe', () => {
  const comAltura = (altura: number): Bloco => ({ ...bloco('d10'), moldura: { ...moldura('d10'), altura } });
  it('acha a maior escala que cabe, em passos de 1%', () => {
    expect(escalaQueCabe(comAltura(30), projeto(), k => 40 * k)).toBe(0.75);
    expect(escalaQueCabe(comAltura(50), projeto(), k => 40 * k)).toBe(1);
  });
  it('nem com 50% cabe: devolve null', () => expect(escalaQueCabe(comAltura(10), projeto(), k => 40 * k)).toBeNull());
  it('aumentar a moldura sobe o bloco quando falta papel embaixo', async () => {
    const { registrarAlturas } = await import('../../editor/estado/medidas');
    usarDocumento.setState({ projeto: mudarMoldura(projeto(), 'd10', { y: 260, altura: 10 }) });
    registrarAlturas({ d10: 40 });
    aumentarMoldura('d10');
    const m = moldura('d10');
    expect(m.altura).toBeCloseTo(40.2);
    expect(m.y + m.altura).toBeLessThanOrEqual(297 - projeto().pagina.margemVertical + 0.05);
  });
});

describe('espaço igual', () => {
  const c = (x: number, largura = 20) => ({ x, y: 0, largura, altura: 20 });
  it('entre dois vizinhos, encaixa no meio e mostra os dois vãos', () => {
    const r = espacoIgual(c(41), 'x', [c(0), c(80)], 2)!;
    expect(r.ajuste).toBeCloseTo(-1);
    expect(r.espacos).toHaveLength(2);
  });
  it('longe demais, não encaixa', () => expect(espacoIgual(c(50), 'x', [c(0), c(80)], 2)).toBeNull());
  it('vizinho em outra faixa não conta', () => expect(espacoIgual(c(41), 'x', [{ ...c(0), y: 200 }, { ...c(80), y: 200 }], 2)).toBeNull());
});
