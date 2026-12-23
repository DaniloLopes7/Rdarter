import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EXEMPLOS_DE_ITEM } from '../../nucleo/exemplos-de-item';
import { lerFuncao } from '../../nucleo/item';
import { abrirSessao, documento, r } from './base';

describe.skipIf(!r)('exemplos da tela Criar item', () => {
  let s: Awaited<ReturnType<typeof abrirSessao>>;
  beforeAll(async () => { s = await abrirSessao(); });
  afterAll(() => s.sessao.encerrar());
  it.each(EXEMPLOS_DE_ITEM.map(e => [e.nome, e] as const))('%s roda sem erro nem aviso e mostra algo', async (_, e) => {
    // Um ajuste sem valor padrão pede uma variável: a tela sugere mtcars.
    const valores = Object.fromEntries(lerFuncao(e.r)!.ajustes.filter(a => a.tipo === 'variavel').map(a => [a.nome, 'mtcars']));
    const x = (await s.testar(documento({ tipo: 'item', id: 'b', modelo: 'b', rotulo: e.nome, r: e.r, valores }))).resultados['b']!;
    expect(x).toMatchObject({ status: 'ok', erros: [], avisos: [] });
    expect(x.graficos.length + (x.partes?.length ?? 0)).toBeGreaterThan(0);
  }, 30000);
});
