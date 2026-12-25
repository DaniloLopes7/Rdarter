import { describe, expect, it } from 'vitest';
import { MODELOS } from '../../nucleo/modelos';
import { todosOsBlocos } from '../../nucleo/blocos';
import { r, testarUmaVez } from './base';

describe.concurrent('modelos no R', () => {
  it.skipIf(!r).each(MODELOS)('$nome roda sem avisos', async (modelo) => {
    const p = modelo.criar(), fim = await testarUmaVez(p);
    expect(fim.falha).toBeUndefined();
    // Uma fala do R sairia impressa no PDF.
    for (const b of todosOsBlocos(p)) if (b.tipo === 'codigo') {
      expect(fim.resultados[b.id], `${b.id}: ${b.r.slice(0, 60)}`).toMatchObject({ status: 'ok', saida: [], avisos: [], erros: [] });
      expect(fim.resultados[b.id]!.graficos).toHaveLength(1);
    }
  }, 40_000);
});
