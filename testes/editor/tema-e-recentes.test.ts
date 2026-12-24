// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ResumoDeProjeto } from '../../nucleo/contrato';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { mudarConfiguracoes, usarConfiguracoes } from '../../editor/estado/configuracoes';
import { usarDocumento } from '../../editor/estado/documento';
import { abrirProjeto, irPara } from '../../editor/estado/navegacao';
import { abrirRecentes, usarInterface } from '../../editor/estado/interface';
import { acompanharRecentes } from '../../editor/estado/recentes';
import { alternarTema, ligarTema, mudarTema, usarTema } from '../../editor/estado/tema';
import { recentesDe } from '../../editor/projetos/resumo';
import { contraste } from '../../nucleo/cor';
import { PAINEL, RELATORIO, preparar } from './base';

let ponte: PonteDeMemoria, parar: () => void = () => {};
beforeEach(async () => { ponte = await preparar(); usarConfiguracoes.setState(await ponte.configuracoes.ler(), true); });
afterEach(() => { parar(); vi.unstubAllGlobals(); });

it('os recentes seguem a ordem de abertura, sem repetir, e trocam o endereço da pasta renomeada', async () => {
  parar = acompanharRecentes();
  await abrirProjeto(PAINEL);
  expect(usarConfiguracoes.getState().recentes).toEqual([PAINEL, RELATORIO]);
  await abrirProjeto(RELATORIO);
  expect(usarConfiguracoes.getState().recentes).toEqual([RELATORIO, PAINEL]);
  usarDocumento.setState({ pasta: '/exemplos/Outro nome' });
  expect(usarConfiguracoes.getState().recentes).toEqual(['/exemplos/Outro nome', PAINEL]);
});
it('mudar uma configuração não apaga os recentes', async () => {
  parar = acompanharRecentes();
  await mudarConfiguracoes(c => ({ ...c, tema: 'escuro' }));
  expect(usarConfiguracoes.getState()).toMatchObject({ tema: 'escuro', recentes: [RELATORIO] });
});
it('a lista pula o que saiu do disco e usa o que está no editor para o documento aberto', () => {
  const p = (pasta: string, titulo = pasta) => ({ pasta, titulo }) as ResumoDeProjeto;
  expect(recentesDe(['a', 'sumiu', 'b'], [p('b'), p('a')], p('a', 'mudou')).map(x => x.titulo)).toEqual(['mudou', 'b']);
});
it('trocar de tela fecha a janela dos recentes', () => {
  abrirRecentes(); expect(usarInterface.getState().recentes).toBe(true);
  irPara('elementos'); expect(usarInterface.getState().recentes).toBe(false);
});
it('o tema segue o sistema até a pessoa escolher, e a escolha é gravada', async () => {
  let ouvir = () => {};
  const sistema = { matches: true, addEventListener: (_: string, f: () => void) => { ouvir = f; }, removeEventListener: () => {} };
  vi.stubGlobal('matchMedia', () => sistema);
  parar = ligarTema();
  const naTela = () => document.documentElement.dataset['tema'];
  expect(naTela()).toBe('escuro');
  sistema.matches = false; ouvir();
  expect(naTela()).toBe('claro');
  alternarTema();
  expect(naTela()).toBe('escuro'); expect(usarTema.getState().escuro).toBe(true);
  await vi.waitFor(async () => expect((await ponte.configuracoes.ler()).tema).toBe('escuro'));
  mudarTema('sistema'); expect(naTela()).toBe('claro');
});
it('a troca passa por uma transição, menos na abertura e para quem pede menos movimento', () => {
  let menosMovimento = false;
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') && menosMovimento, addEventListener: () => {}, removeEventListener: () => {} }));
  const promessa = Promise.resolve(), transicao = vi.fn((trocar: () => void) => { trocar(); return { ready: promessa, finished: promessa }; });
  Object.assign(document, { startViewTransition: transicao });
  try {
    parar = ligarTema();
    expect(transicao).not.toHaveBeenCalled();
    mudarTema('escuro');
    expect(transicao).toHaveBeenCalledTimes(1); expect(document.documentElement.dataset['tema']).toBe('escuro');
    // A mesma cor na tela não anima.
    mudarTema('escuro'); expect(transicao).toHaveBeenCalledTimes(1);
    menosMovimento = true;
    mudarTema('claro');
    expect(transicao).toHaveBeenCalledTimes(1); expect(document.documentElement.dataset['tema']).toBe('claro');
  } finally { Reflect.deleteProperty(document, 'startViewTransition'); }
});

const css = readFileSync('editor/tema.css', 'utf8');
const ler = (inicio: string) => { const i = css.indexOf(inicio); return Object.fromEntries([...css.slice(i, css.indexOf('\n}', i)).matchAll(/--([\w-]+): (#[\da-f]{6});/g)].map(m => [m[1]!, m[2]!])); };
const claro = ler(':root, .rd-papel'), escuro = { ...claro, ...ler(':root[data-tema=escuro], ') };
// Texto comum pede 4,5:1.
const PARES: [string, string][] = [
  ...['tinta', 'tinta-media', 'tinta-suave', 'tinta-fraca', 'tinta-item'].flatMap((t): [string, string][] => ['fundo-janela', 'superficie', 'superficie-alta'].map(f => [t, f])),
  ['tinta-item', 'fundo-dica'], ['tinta-suave', 'fundo-trilho'], ['tinta-suave', 'fundo-previa'], ['superficie', 'tinta'], ['selecao-tinta', 'selecao-fundo'], ['erro', 'erro-fundo'], ['erro-acao', 'superficie-alta'], ['erro-acao', 'fundo-janela'], ['certo', 'certo-fundo'],
  ['aviso', 'aviso-fundo'], ['aviso-tinta', 'aviso-fundo'], ['campo', 'fundo-janela'], ['sobre-cor', 'erro-botao'], ['sobre-cor', 'erro-forte'], ['torrada-tinta', 'torrada'], ['emblema-tinta', 'emblema'],
  ...['numero', 'texto', 'atribuicao', 'comentario'].map((s): [string, string] => [`sintaxe-${s}`, 'fundo-janela']),
];
it.each([['claro', claro], ['escuro', escuro]] as const)('todo texto do tema %s tem contraste', (_, t) => {
  expect(PARES.map(([a, b]) => [a, b, contraste(t[a]!, t[b]!)] as const).filter(([, , c]) => c < 4.5)).toEqual([]);
});
