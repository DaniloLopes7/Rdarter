// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { arrastarDocumento, desfazer, mudarDocumento, terminarArraste, usarDocumento } from '../../editor/estado/documento';
import { usarConfiguracoes } from '../../editor/estado/configuracoes';
import { usarInterface } from '../../editor/estado/interface';
import { abrirProjeto, testarTudo } from '../../editor/estado/navegacao';
import { MARCA_DE_PESADO } from '../../nucleo/contrato';
import { blocosComErro, observarExecucao, porResultados, usarResultados } from '../../editor/estado/resultados';
import { moverBloco, removerBlocos } from '../../nucleo/secoes';
import { escreverR, intitular, PAINEL, passar, preparar, projeto } from './base';

let ponte: PonteDeMemoria, parar: () => void, testes: MockInstance<PonteDeMemoria['r']['testar']>;
const res = () => usarResultados.getState();
const erros = () => blocosComErro(projeto(), res());
beforeEach(async () => {
  vi.useFakeTimers();
  usarConfiguracoes.setState(usarConfiguracoes.getInitialState(), true);
  ponte = await preparar();
  testes = vi.spyOn(ponte.r, 'testar');
  parar = observarExecucao();
  await passar(0);
});
afterEach(() => { parar(); vi.useRealTimers(); });

describe('teste automático', () => {
  it('não roda nada em repouso', async () => {
    await passar(60_000);
    expect(testes).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('espera a pessoa parar de digitar e corrige o erro', async () => {
    expect(erros()).toEqual(['b8']);
    mudarDocumento(escreverR('b8', 'round(mean(vendas), 1)'), 'b8:r');
    expect(res().alterados).toEqual({ b8: true });
    expect(erros()).toEqual([]);
    await passar(1400);
    expect(testes).not.toHaveBeenCalled();
    await passar(300);
    expect(testes).toHaveBeenCalledTimes(1);
    expect(res().porBloco['b8']).toMatchObject({ status: 'ok', saida: ['[1] 21.7'] });
    expect(res()).toMatchObject({ alterados: {}, testando: false });
  });
  it('na segunda vez, continua do bloco alterado', async () => {
    mudarDocumento(escreverR('b8', 'mean(vendas)'));
    await passar(3000);
    expect(testes.mock.calls[0]![0].desde).toBeUndefined();
    mudarDocumento(escreverR('b8', 'max(vendas)'));
    await passar(3000);
    expect(testes.mock.calls[1]![0].desde).toBe('b8');
    expect(res().porBloco['b8']?.saida).toEqual(['[1] 35']);
  });
  it('descarta o resultado do código que mudou durante o teste', async () => {
    mudarDocumento(escreverR('b8', 'min(vendas)'));
    await passar(1500 + 15);
    expect(res().testando).toBe(true);
    mudarDocumento(escreverR('b8', 'max(vendas)'));
    await passar(100);
    expect(res().porBloco['b8']?.saida).toEqual([]);
    expect(res().alterados).toEqual({ b8: true });
    await passar(3000);
    expect(res().porBloco['b8']?.saida).toEqual(['[1] 35']);
  });
  it('mudar texto, título ou tabela não roda o R', async () => {
    mudarDocumento(intitular('Outro'));
    await passar(5000);
    expect(testes).not.toHaveBeenCalled();
  });
  it('excluir ou mover um código roda sem esperar a digitação', async () => {
    mudarDocumento(p => removerBlocos(p, ['b7']));
    await passar(700);
    expect(testes).toHaveBeenCalledTimes(1);
    expect(erros()).toEqual(['b8', 'b9']);
    desfazer();
    await passar(700);
    expect(erros()).toEqual(['b8']);
    mudarDocumento(p => moverBloco(p, 'b9', { secao: 'q0', indice: 0 }));
    await passar(700);
    expect(erros()).toEqual(['b9', 'b8']);
  });
  it('espera o fim do arraste', async () => {
    arrastarDocumento(p => moverBloco(p, 'b9', { secao: 'q0', indice: 0 }));
    await passar(5000);
    expect(testes).not.toHaveBeenCalled();
    terminarArraste();
    await passar(700);
    expect(testes).toHaveBeenCalledTimes(1);
  });
  it('refaz sozinho o desenho marcado como pesado, e mostra o antigo enquanto isso', async () => {
    const { porBloco } = res(), pesado = { ...porBloco['b9']!, graficos: ['rdarter://projeto/x/.rdarter/figuras/b9-1.svg?v=1' + MARCA_DE_PESADO] };
    porResultados({ ...porBloco, b9: pesado });
    expect(res().porBloco['b9']).toBe(pesado);
    await passar(700);
    expect(testes).toHaveBeenCalledTimes(1);
    expect(res().porBloco['b9']).not.toBe(pesado);
    // Refeito, não roda de novo.
    await passar(5000);
    expect(testes).toHaveBeenCalledTimes(1);
  });
  it('escrever em um texto não refaz a conta dos códigos das outras páginas, e mudar o código refaz', async () => {
    mudarDocumento(p => ({ ...p, secoes: p.secoes.map(s => ({ ...s, blocos: s.blocos.map(b => b.tipo === 'texto' ? { ...b, html: '<p>x</p>' } : b) })) }));
    await passar(5000);
    expect(testes).not.toHaveBeenCalled();
    mudarDocumento(p => ({ ...p, pagina: { ...p.pagina, margemLateral: p.pagina.margemLateral + 1 }, secoes: p.secoes.map(s => ({ ...s, blocos: s.blocos.map(b => b.id === 'b8' && b.tipo === 'codigo' ? { ...b, r: '1 + 1' } : b) })) }));
    expect(res().alterados).toHaveProperty('b8');
  });
  it('desligado, só o botão Testar roda', async () => {
    usarConfiguracoes.setState(c => ({ execucao: { ...c.execucao, testarEnquantoEscrevo: false } }));
    mudarDocumento(escreverR('b8', 'max(vendas)'));
    await passar(5000);
    expect(testes).not.toHaveBeenCalled();
    testarTudo();
    await passar(200);
    expect(res().porBloco['b8']?.saida).toEqual(['[1] 35']);
  });
});

describe('troca de projeto e avisos', () => {
  it('não aplica no projeto novo a resposta do anterior', async () => {
    testarTudo();
    await passar(12);
    const abrindo = abrirProjeto(PAINEL);
    await passar(500); await abrindo;
    expect(Object.keys(res().porBloco).every(id => id.startsWith('d'))).toBe(true);
    expect(res().testando).toBe(false);
  });
  it('ignora eventos com número de pedido antigo', async () => {
    testarTudo(); testarTudo();
    await passar(300);
    expect(testes).toHaveBeenCalledTimes(2);
    expect(res().testando).toBe(false);
  });
  it('Testar conta os erros, e Mostrar seleciona o bloco', async () => {
    testarTudo();
    await passar(300);
    const { aviso } = usarInterface.getState();
    expect(aviso).toMatchObject({ texto: '1 bloco com erro', botao: 'Mostrar' });
    aviso!.aoClicar();
    expect(usarInterface.getState().selecao).toEqual(['b8']);
  });
  it('projeto aberto sem rodar nunca chama o R sozinho', async () => {
    usarDocumento.setState({ semRodar: true });
    mudarDocumento(escreverR('b8', '1'));
    await passar(5000);
    testarTudo();
    await passar(100);
    expect(testes).not.toHaveBeenCalled();
    expect(usarInterface.getState().pergunta?.sim).toBe('Confiar e rodar');
  });
  it('sem R, o botão explica o que falta', async () => {
    ponte.fingir.semR(true);
    testarTudo();
    await passar(10);
    expect(usarInterface.getState().aviso?.texto).toContain('R não foi encontrado');
    expect(res()).toMatchObject({ testando: false, situacao: { estado: 'ausente' } });
  });
});
