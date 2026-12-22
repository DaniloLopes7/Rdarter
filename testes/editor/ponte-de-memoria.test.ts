import { describe, expect, it } from 'vitest';
import { RELATORIO_CORRIGIDO } from '../../editor/dev/exemplos';
import { rodarR } from '../../editor/dev/r-simulado';
import { EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';

describe('R simulado', () => {
  it('dá os resultados do protótipo para os exemplos', () => {
    const r = rodarR(EXEMPLO_RELATORIO);
    expect(r['b7']?.saida).toEqual(['[1] 21.66667']);
    expect(r['b8']).toMatchObject({ status: 'erro', erros: [{ mensagem: "objeto 'media' não encontrado", linha: 1 }] });
    expect(r['b9']?.graficos).toHaveLength(1);
    expect(rodarR(RELATORIO_CORRIGIDO)['b8']?.saida).toEqual(['[1] 21.7']);
    expect(Object.values(rodarR(EXEMPLO_PAINEL)).every(x => x.status === 'ok')).toBe(true);
  });
});
