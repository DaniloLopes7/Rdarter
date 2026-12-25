import { describe, expect, it } from 'vitest';
import { GUIA, INSTRUCOES } from '../../agentes/guia';
import { listarModelos, verModelos } from '../../agentes/modelos';
import { CLIMAS } from '../../nucleo/climas';
import { PARTES } from '../../nucleo/compor';
import { DESENHOS } from '../../nucleo/graficos-prontos';
import { MODELOS_NOVOS } from '../../nucleo/modelos/novos';

/** Letras por token em português, medidas por baixo: a conta erra para mais, nunca para menos. */
const tokens = (t: string) => Math.ceil(t.length / 3.3);

describe('modelos para a IA', () => {
  it('a lista inteira cabe em 1.500 tokens e tem todos', () => {
    const lista = listarModelos();
    expect(tokens(lista)).toBeLessThanOrEqual(1500);
    for (const m of MODELOS_NOVOS) expect(lista).toContain(`\n${m.chave}: `);
  });
  it.each([['proposta de serviço com preço', 'proposta'], ['relatorio de vendas por loja', 'vendas'], ['cronograma da obra', 'obra'], ['pesquisa de satisfação', 'satisfacao'], ['pedir dinheiro a investidores', 'investidores'], ['artigo científico', 'artigo'], ['reunião de diretoria', 'diretoria']])('“%s” acha %s entre os três primeiros', (busca, chave) => {
    expect([...listarModelos(busca).matchAll(/^([a-z]+): /gm)].slice(0, 3).map((m) => m[1])).toContain(chave);
  });
  it('sem nada parecido, manda desenhar em vez de forçar um modelo', () => {
    expect(listarModelos('cardápio de sorveteria')).toMatch(/Nenhum modelo.*desenhar_pagina/s);
    expect(tokens(listarModelos('cardápio de sorveteria'))).toBeLessThan(120);
  });
  it('mostra o que preencher, com o limite de letras, e o que se repete aparece uma vez', () => {
    const v = verModelos(['vendas']);
    expect(v).toContain('## vendas/1 Capa com a meta');
    expect(v).toMatch(/^t5 \[até 5\] 89%$/m);
    expect(v).toMatch(/^dados1\.gente \[4 números\] 1000, 460, 212, 84$/m);
    expect(v).toMatch(/^foto1 esferas-azuis$/m);
    expect(v.match(/Casa Lavanda/g)).toHaveLength(1);
    expect(verModelos(['vendas/3', 'obra/2'])).toMatch(/## vendas\/3 .*## obra\/2 /s);
  });
  it('os textos de um mesmo cartão vêm juntos, com as chaves de sempre', () => {
    // Na capa da proposta, a legenda do pé do cartão é desenhada depois dos outros cartões.
    const v = verModelos(['proposta/1']);
    expect(v).toMatch(/^t14 .*−3\nt15 .*dias em cada entrega\nt18 .*meta$/m);
    expect(v).toMatch(/^t12 .*14\nt13 .*semanas de trabalho\nt17 .*5 pessoas$/m);
  });
  it('qualquer modelo inteiro se lê em até 1.500 tokens', () => {
    for (const m of MODELOS_NOVOS) expect(tokens(verModelos([m.chave])), m.chave).toBeLessThanOrEqual(1500);
  });
  it('chave errada: mostra as que existem', () => expect(() => verModelos(['curriculo'])).toThrow(/curriculo.*proposta/s));
});
describe('guia curto', () => {
  it('cabe em 1.200 tokens e cita cada clima, parte e gráfico', () => {
    expect(tokens(GUIA.design)).toBeLessThanOrEqual(1200);
    for (const n of [...Object.keys(CLIMAS), ...Object.keys(PARTES), ...Object.keys(DESENHOS)]) expect(GUIA.design).toMatch(new RegExp(`\\b${n}\\b`));
  });
  it('as instruções mostram o caminho: procurar, preencher e, se nada servir, desenhar', () => {
    for (const n of ['modelos', 'criar_projeto', 'desenhar_pagina', 'testar', 'ver_paginas', 'exportar', 'guia']) expect(INSTRUCOES).toContain(n);
  });
});
