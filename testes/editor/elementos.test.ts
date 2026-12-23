// @vitest-environment jsdom
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ElementoIsolado } from '../../editor/blocos/ElementoIsolado';
import { atualizarCopias, blocosDesatualizados } from '../../editor/estado/copias';
import { carregarBiblioteca, usarBiblioteca } from '../../editor/estado/biblioteca';
import { desfazer } from '../../editor/estado/documento';
import { RASCUNHO_VAZIO, arrastarRascunho, cancelarArrasteDoRascunho, desfazerRascunho, erroDeSintaxe, mudarRascunho, porRascunho, rascunhoDe, salvarRascunho, terminarArrasteDoRascunho, usarRascunho } from '../../editor/estado/rascunho';
import { salvarElementoEmEdicao } from '../../editor/estado/acoes';
import { barrasDoCodigo, descreverElemento, filtrar, grupoDoElemento } from '../../editor/elementos/grupos';
import { trechoMudado } from '../../editor/elementos/trechoMudado';
import type { Bloco, BlocoElemento, Elemento, ElementoHtml } from '../../nucleo/tipos';
import { preparar, projeto } from './base';

const html = (rotulo: string, codigo = '<p>{{a}}</p>', campos = ['a']): ElementoHtml => ({ formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: rotulo, rotulo, html: codigo, css: '', campos, exemplo: {} });
const deBloco = (rotulo: string, bloco: Bloco): Elemento => ({ formato: 'rdarter/elemento', versao: 2, tipo: 'bloco', nome: rotulo, rotulo, bloco });
const css = () => usarRascunho.getState().rascunho.css;
const usos = () => projeto().secoes.flatMap(s => s.blocos).filter((b): b is BlocoElemento => b.tipo === 'elemento');

describe('elemento isolado', () => {
  const montar = (codigo: string, estilo: string, campos?: Record<string, string>) => {
    const lugar = document.body.appendChild(document.createElement('div'));
    flushSync(() => createRoot(lugar).render(createElement(ElementoIsolado, { html: codigo, css: estilo, campos })));
    return { lugar, sombra: lugar.querySelector('div > div > div')!.shadowRoot! };
  };
  it('fica em shadow root, sem script, evento nem endereço da internet no CSS', () => {
    const { lugar, sombra } = montar('<p onclick="x()" style="background:url(https://a.invalid/x)">oi</p><script>x()</script><img src="x" onerror="x()">', 'p { color: red; background: url(https://a.invalid/y) }');
    expect(lugar.querySelector('p')).toBeNull();
    expect(sombra.innerHTML).toContain('color: red');
    expect(sombra.innerHTML).not.toMatch(/onclick|onerror|<script|a\.invalid/);
  });
  it('link para o próprio app e formulário não saem da página; endereço da internet segue', () => {
    const { sombra } = montar('<a href="index.html"><b>1</b></a><a href="">2</a><a href="#x">3</a><a href="https://exemplo.org/">4</a><form><button>5</button></form>', '');
    const livre = (alvo: Element, tipo: string) => alvo.dispatchEvent(new Event(tipo, { bubbles: true, cancelable: true }));
    expect(['b', 'a:nth-of-type(2)', 'a:nth-of-type(3)', 'a:nth-of-type(4)'].map(s => livre(sombra.querySelector(s)!, 'click'))).toEqual([false, false, false, true]);
    expect(livre(sombra.querySelector('form')!, 'submit')).toBe(false);
  });
  it('escapa o valor do campo', () => {
    const { sombra } = montar('<p>{{a}}</p>', '', { a: '<b>x</b>' });
    expect(sombra.querySelector('b')).toBeNull();
    expect(sombra.querySelector('p')!.textContent).toBe('<b>x</b>');
  });
});

describe('biblioteca', () => {
  const grafico = deBloco('Gráfico', { tipo: 'codigo', id: 'q', r: 'barplot(c(3, 5))' } as Bloco), foto = html('Foto', '<img src="data:image/png;base64,AA==">', []), cartao = html('Cartão');
  it('separa HTML, código e imagem', () => expect([cartao, grafico, foto].map(grupoDoElemento)).toEqual(['html', 'codigo', 'imagem']));
  it('busca sem diferenciar acento nem maiúscula, dentro do filtro', () => {
    expect(filtrar([cartao, grafico, foto], 'todos', 'CARTAO ')).toEqual([cartao]);
    expect(filtrar([cartao, grafico, foto], 'codigo', 'cartao')).toEqual([]);
  });
  it('conta os campos e diz se está em uso', () => {
    expect(descreverElemento(cartao, true)).toBe('1 campo, em uso');
    expect(descreverElemento(html('x', '<p></p>', []), false)).toBe('0 campos');
  });
  it('só desenha barras de números escritos no código', () => {
    expect(barrasDoCodigo('barplot(c(3, 5.5))')).toEqual([3, 5.5]);
    expect(barrasDoCodigo('barplot(vendas)')).toBeNull();
    expect(barrasDoCodigo('barplot(c(1,,2))')).toBeNull();
  });
});

describe('rascunho', () => {
  beforeEach(async () => { await preparar(); porRascunho({ ...RASCUNHO_VAZIO, rotulo: 'X', html: '<p></p>', css: 'p { color: red; }', exemplo: {} }); });
  it('um arraste é um passo no desfazer', () => {
    for (const c of ['blue', 'green', 'black']) arrastarRascunho(r => ({ css: `${r.css} /* ${c} */` }));
    terminarArrasteDoRascunho();
    expect(css()).toBe('p { color: red; } /* black */');
    desfazerRascunho();
    expect(css()).toBe('p { color: red; }');
    expect(usarRascunho.getState().passado).toHaveLength(0);
  });
  it('cancelar volta ao começo, sem deixar passo nem marca de não salvo', () => {
    arrastarRascunho(() => ({ css: 'p {}' }));
    cancelarArrasteDoRascunho();
    expect(css()).toBe('p { color: red; }');
    expect(usarRascunho.getState()).toMatchObject({ sujo: false, passado: [] });
  });
  it('não grava CSS pela metade', async () => {
    mudarRascunho({ css: 'p { color' });
    expect(erroDeSintaxe(css())).toMatch(/^CSS:/);
    const antes = usarBiblioteca.getState().elementos;
    expect(await salvarRascunho()).toBeNull();
    expect(usarBiblioteca.getState().elementos).toBe(antes);
    expect(usarRascunho.getState().sujo).toBe(true);
  });
  it('troca só o trecho que mudou', () => expect(trechoMudado('a: 1; b: 2;', 'a: 1; b: 34;')).toEqual({ from: 9, to: 10, insert: '34' }));
});

describe('cópia do projeto e biblioteca', () => {
  const modelo = () => usarBiblioteca.getState().elementos.find((e): e is ElementoHtml => e.nome === usos()[0]!.modelo && e.tipo === 'html')!;
  beforeEach(async () => {
    await preparar();
    await carregarBiblioteca();
    // Uma cópia igual à da biblioteca é o ponto de partida.
    atualizarCopias(usos().map(b => b.id));
  });
  it('a cópia fica como está até a pessoa atualizar, e os campos dela ficam', () => {
    const [bloco] = usos(), m = modelo();
    usarBiblioteca.setState(s => ({ elementos: s.elementos.map(e => e === m ? { ...m, css: '.novo { color: red; }' } : e) }));
    expect(usos()[0]!.copia!.css).toBe(bloco!.copia!.css);
    expect(blocosDesatualizados(projeto(), usarBiblioteca.getState().elementos).map(b => b.id)).toContain(bloco!.id);
    atualizarCopias([bloco!.id]);
    expect(usos()[0]).toMatchObject({ copia: { css: '.novo { color: red; }' }, campos: bloco!.campos });
    desfazer();
    expect(usos()[0]!.copia!.css).toBe(bloco!.copia!.css);
  });
  it('salvar um elemento muda os usos do documento aberto', async () => {
    const m = modelo();
    porRascunho(rascunhoDe(m), { nome: m.nome });
    mudarRascunho({ css: `${m.css}\n.fim { color: red; }` });
    await salvarElementoEmEdicao();
    expect(usos().find(b => b.modelo === m.nome)!.copia!.css).toContain('.fim');
  });
});
