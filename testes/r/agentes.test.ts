import { afterAll, describe, expect, it } from 'vitest';
import type { Edicao } from '../../nucleo/edicoes';
import { instalar } from '../agentes/base';
import { r } from './base';

const codigo = (texto: string, mais: object = {}): Edicao => ({ acao: 'inserir_bloco', bloco: { tipo: 'codigo', r: texto, ...mais } });
describe.runIf(r)('um agente roda o R', async () => {
  const { oficina, trabalhos } = await instalar();
  afterAll(() => oficina.encerrar());

  it('devolve saída, gráfico e erro por bloco, e guarda para a próxima leitura', async () => {
    const { pasta, novos } = await oficina.criarProjeto('Vendas', [codigo('v <- c(10, 20, 35)\nmean(v)\nbarplot(v)'), codigo('sum(vv)')]), avancos: string[] = [];
    const { resultados, imagens } = await oficina.testar(pasta, { graficos: true }, undefined, (n, total) => avancos.push(`${n}/${total}`));
    expect(resultados).toMatchObject({ b1: { status: 'ok', saida: ['[1] 21.66667'] }, b2: { status: 'erro', erros: [{ mensagem: expect.stringContaining("'vv'") }] } });
    expect(imagens.map(i => [i.titulo, i.png.subarray(1, 4).toString()])).toEqual([['Gráfico 1 do bloco b1', 'PNG']]);
    expect(avancos).toEqual(['1/2', '2/2']);
    await oficina.editarProjeto(pasta, [{ acao: 'mudar_bloco', id: novos[1]!, mudancas: { r: 'sum(v)' } }]);
    // O que mudou perde o resultado; o resto continua.
    expect(Object.keys((await oficina.lerProjeto(pasta)).resultados)).toEqual(['b1']);
    expect((await oficina.testar(pasta, { desde: 'b2' })).resultados).toMatchObject({ b1: { status: 'ok' }, b2: { status: 'ok', saida: ['[1] 65'] } });
    expect(Object.keys((await oficina.lerProjeto(pasta)).resultados)).toEqual(['b1', 'b2']);
  }, 30_000);
  it('dois testes ao mesmo tempo não se misturam, e um pedido cancelado não derruba o seguinte', async () => {
    const [a, b] = await Promise.all(['1', '2'].map(n => oficina.criarProjeto('P' + n, [codigo(`Sys.sleep(.3); ${n}`)]))), parar = new AbortController();
    const [ra, rb] = await Promise.all([oficina.testar(a!.pasta), oficina.testar(b!.pasta)]);
    expect([ra.resultados.b1!.saida, rb.resultados.b1!.saida]).toEqual([['[1] 1'], ['[1] 2']]);
    const lento = oficina.criarProjeto('Lento', [codigo('Sys.sleep(20)', { tempoLimite: 30 })]).then(p => oficina.testar(p.pasta, {}, parar.signal));
    setTimeout(() => parar.abort(), 800);
    await expect(lento).rejects.toThrow();
    expect((await oficina.testar(a!.pasta)).resultados.b1!.status).toBe('ok');
  }, 40_000);
  it('um elemento com código em R roda antes de aparecer na imagem', async () => {
    await oficina.salvarElemento({ rotulo: 'Item', r: 'f <- function(n = 3) sum(1:n)' });
    expect((await oficina.verElemento('item')).resultado).toMatchObject({ status: 'ok', partes: [{ tipo: 'texto', paragrafos: ['6'] }] });
    expect(trabalhos.at(-1)).toMatchObject({ tipo: 'ver-solto', resultados: { agente: { status: 'ok' } } });
  }, 30_000);
});
