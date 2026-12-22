import { expect, it } from 'vitest';
import { MODELOS } from '../../nucleo/modelos';
import { todosOsBlocos } from '../../nucleo/blocos';
import indice from '../../editor/projetos/graficos/indice.json';
import { SAIDAS_DOS_MODELOS } from '../../editor/projetos/modelos-prontos';
import { r, testarUmaVez } from './base';

it.skipIf(!r).each(MODELOS)(
  '$nome roda sem avisos',
  async (modelo) => {
    const p = modelo.criar();
    const fim = await testarUmaVez(p);
    expect(fim.falha).toBeUndefined();
    for (const b of todosOsBlocos(p))
      if (b.tipo === 'codigo') {
        const resultado = fim.resultados[b.id];
        expect(resultado).toMatchObject({ status: 'ok', avisos: [], erros: [] });
        // A miniatura mostra a saída guardada: ela precisa ser a que o R dá.
        expect(resultado!.saida.join('\n').trimEnd()).toBe((SAIDAS_DOS_MODELOS[b.r] ?? '').trimEnd());
        expect(resultado!.graficos).toHaveLength(Object.hasOwn(indice, modelo.chave + '-' + b.id) ? 1 : 0);
      }
  },
  20000,
);
