import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { criarFechamento } from '../../app/fechamento';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
function preparar(responde = true, fecharMesmoAssim = false) {
  const j = { pedir: vi.fn(), responde: vi.fn(async () => responde), perguntar: vi.fn(async () => fecharMesmoAssim), destruir: vi.fn() };
  return { j, f: criarFechamento(j, 5000) };
}
it('antes de a página ouvir o pedido, fecha direto', () => {
  const { j, f } = preparar();
  expect(f.aoFechar()).toBe(true);
  expect(j.pedir).not.toHaveBeenCalled();
});
it('espera a pessoa sem prazo enquanto a página responde, e pede de novo a cada clique', async () => {
  const { j, f } = preparar();
  f.ligar();
  expect(f.aoFechar()).toBe(false);
  await vi.advanceTimersByTimeAsync(600_000);
  expect(j.perguntar).not.toHaveBeenCalled();
  expect(j.destruir).not.toHaveBeenCalled();
  expect(f.aoFechar()).toBe(false);
  expect(j.pedir).toHaveBeenCalledTimes(2);
  f.pronto();
  expect(j.destruir).toHaveBeenCalledTimes(1);
});
it('página travada: pergunta; esperar volta a conferir e fechar encerra', async () => {
  const { j, f } = preparar(false);
  f.ligar(); f.aoFechar();
  await vi.advanceTimersByTimeAsync(5000);
  expect(j.perguntar).toHaveBeenCalledTimes(1);
  expect(j.destruir).not.toHaveBeenCalled();
  j.perguntar.mockResolvedValue(true);
  await vi.advanceTimersByTimeAsync(5000);
  expect(j.destruir).toHaveBeenCalledTimes(1);
});
it('um novo pedido de fechar invalida a verificação anterior', async () => {
  const { j, f } = preparar();
  j.responde.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 3000, false)));
  f.ligar(); f.aoFechar();
  await vi.advanceTimersByTimeAsync(6000);
  f.aoFechar();
  await vi.advanceTimersByTimeAsync(6000);
  expect(j.perguntar).not.toHaveBeenCalled();
  expect(j.responde).toHaveBeenCalledTimes(2);
});
