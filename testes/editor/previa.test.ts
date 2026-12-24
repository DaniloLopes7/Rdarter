// @vitest-environment jsdom
import { semAlterados, usarResultados } from '../../editor/estado/resultados';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { desfazer, mudarDocumento } from '../../editor/estado/documento';
import { usarInterface } from '../../editor/estado/interface';
import { abrirProjeto } from '../../editor/estado/navegacao';
import { limparBloco } from '../../editor/folhas/documento-em-sombra';
import { mudarPapel } from '../../editor/previa/PainelDaPagina';
import { ESPERA_DA_PREVIA, usarPdfDaPrevia } from '../../editor/previa/usarPdfDaPrevia';
import { textoDosCortes, textoDosErros } from '../../editor/telas/Previa';
import type { Bloco } from '../../nucleo/tipos';
import { intitular, PAINEL, passar, preparar, projeto } from './base';

const fechados: number[] = [];
let abertos = 0;
vi.mock('../../editor/folhas/medir-no-papel', () => ({ medirNoPapel: async () => ({ alturas: {}, altos: [] }) }));
vi.mock('../../editor/previa/leitor-de-pdf', () => ({
  criarLeitor: () => ({ abrir: async () => { const n = ++abertos; return { paginas: n, largura: 794, altura: 1123, desenhar: () => ({ pronto: Promise.resolve(null), cancelar() {} }), fechar: () => { fechados.push(n); } }; }, fechar() {} }),
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let ponte: PonteDeMemoria, raiz: Root, estado: ReturnType<typeof usarPdfDaPrevia>, pedidos: ReturnType<typeof vi.fn>;
const Sonda = () => { estado = usarPdfDaPrevia(); return null; };
const esperar = (ms: number) => act(async () => { await passar(ms); });
beforeEach(async () => {
  vi.useFakeTimers(); ponte = await preparar();
  pedidos = vi.fn(async () => { await new Promise(f => setTimeout(f, 100)); return { ok: true as const, valor: new Uint8Array(4) }; });
  ponte.pdf.previa = pedidos as unknown as PonteDeMemoria['pdf']['previa'];
  abertos = 0; fechados.length = 0; raiz = createRoot(document.createElement('div'));
});
afterEach(async () => { await act(async () => raiz.unmount()); vi.useRealTimers(); });
const mostrar = async () => { await act(async () => { raiz.render(createElement(Sonda)); }); await esperar(300); };

it('espera a pessoa parar de mexer e pede um PDF só', async () => {
  await mostrar();
  expect(pedidos).toHaveBeenCalledTimes(1);
  for (const t of ['a', 'ab', 'abc']) { act(() => mudarDocumento(intitular(t))); await esperar(ESPERA_DA_PREVIA - 100); }
  expect(pedidos).toHaveBeenCalledTimes(1);
  await esperar(500);
  expect(pedidos).toHaveBeenCalledTimes(2);
  expect(pedidos.mock.calls[1]![2]).toMatchObject({ titulo: 'abc' });
});
it('mantém o PDF antigo até o novo chegar, e só então o fecha', async () => {
  await mostrar();
  act(() => mudarDocumento(intitular('b')));
  await esperar(ESPERA_DA_PREVIA + 50);
  expect(estado).toMatchObject({ atualizando: true, pdf: { paginas: 1 } });
  expect(fechados).toEqual([]);
  await esperar(300);
  expect(estado).toMatchObject({ atualizando: false, pdf: { paginas: 2 } });
  expect(fechados).toEqual([1]);
});
it('desfazer durante a montagem não deixa na tela o PDF da versão desfeita', async () => {
  await mostrar();
  pedidos.mockImplementation(async () => { await new Promise(f => setTimeout(f, 3000)); return { ok: true, valor: new Uint8Array(4) }; });
  const { titulo } = projeto();
  act(() => mudarDocumento(intitular('desfeito')));
  await esperar(ESPERA_DA_PREVIA + 500);
  act(() => desfazer());
  await esperar(10_000);
  expect(pedidos.mock.calls.map(c => (c[2] as { titulo: string }).titulo)).toEqual([titulo, 'desfeito', titulo]);
  expect(estado.atualizando).toBe(false);
});
it('mudança durante a geração não abre dois pedidos ao mesmo tempo', async () => {
  let juntos = 0, maximo = 0;
  pedidos.mockImplementation(async () => { maximo = Math.max(maximo, ++juntos); await new Promise(f => setTimeout(f, 3000)); juntos--; return { ok: true, valor: new Uint8Array(4) }; });
  act(() => mudarDocumento(intitular('antes')));
  await mostrar();
  act(() => mudarDocumento(intitular('durante')));
  await esperar(9000);
  expect(maximo).toBe(1);
  expect(pedidos.mock.calls.at(-1)![2]).toMatchObject({ titulo: 'durante' });
});
it('falha mantém o PDF e tentar de novo a resolve', async () => {
  await mostrar();
  pedidos.mockResolvedValueOnce({ ok: false, mensagem: 'O Pandoc parou.' });
  act(() => mudarDocumento(intitular('c'))); await esperar(ESPERA_DA_PREVIA + 200);
  expect(estado).toMatchObject({ falha: { mensagem: 'O Pandoc parou.' }, pdf: { paginas: 1 }, atualizando: false });
  await act(async () => estado.tentarDeNovo()); await esperar(300);
  expect(estado).toMatchObject({ falha: null, pdf: { paginas: 2 } });
});
it('voltar à Prévia sem mudar nada não gera de novo', async () => {
  act(() => mudarDocumento(intitular('volta')));
  await mostrar(); await act(async () => raiz.unmount());
  raiz = createRoot(document.createElement('div')); await mostrar();
  expect(pedidos).toHaveBeenCalledTimes(1);
});

it('resultado de código alterado não vai para a Prévia', () => {
  const r = { status: 'ok' as const, saida: [], avisos: [], erros: [], graficos: [] };
  expect(Object.keys(semAlterados({ a: r, b: r }, { a: true }))).toEqual(['b']);
});
it('trocar o papel ajusta as páginas livres e Desfazer volta tudo', async () => {
  const a = abrirProjeto(PAINEL); await passar(50); await a;
  const antes = projeto().secoes;
  mudarPapel({ tamanho: 'A3' });
  expect(projeto().pagina.tamanho).toBe('A3');
  expect(projeto().secoes).not.toEqual(antes);
  expect(usarInterface.getState().aviso?.texto).toBe('As páginas livres foram ajustadas ao novo tamanho');
  desfazer();
  expect(projeto().secoes).toEqual(antes);
  mudarPapel({ tamanho: projeto().pagina.tamanho });
  expect(projeto().secoes).toEqual(antes);
});
it('textos das faixas', () => {
  expect(textoDosErros(1)).toBe('1 bloco com erro impede a geração do PDF.');
  expect(textoDosErros(2)).toBe('2 blocos com erro impedem a geração do PDF.');
  expect(textoDosCortes([{ bloco: 'a', secao: 's', pagina: 2, tipo: 'nao-cabe' }])).toBe('Na página 2, um bloco não cabe na moldura e vai sair cortado.');
});
it('miniatura de projeto de fora não leva script nem evento', () => {
  const texto = projeto().secoes.flatMap(s => s.blocos).find(b => b.tipo === 'texto')!;
  const limpo = limparBloco({ ...texto, html: '<p>oi<img src=x onerror="alert(1)"><script>alert(2)</script></p>' } as Bloco);
  expect(limpo.tipo === 'texto' && limpo.html).toMatch(/oi/);
  expect(JSON.stringify(limpo)).not.toMatch(/onerror|script/);
});
it('indica resultados antigos até abrir o novo PDF, inclusive após falha', async () => {
  await mostrar();
  pedidos.mockResolvedValueOnce({ ok: false, mensagem: 'Falhou' });
  act(() => usarResultados.setState({ porBloco: { ...usarResultados.getState().porBloco } }));
  expect(estado.resultadosAntigos).toBe(true);
  await esperar(900);
  expect(estado.falha).toBeTruthy();
  expect(estado.resultadosAntigos).toBe(true);
  await act(async () => estado.tentarDeNovo());
  expect(estado.resultadosAntigos).toBe(true);
  await esperar(300);
  expect(estado.resultadosAntigos).toBe(false);
});
