// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { arrastarDocumento, cancelarArraste, desfazer, gravarAgora, mudarDocumento, refazer, terminarArraste } from '../../editor/estado/documento';
import { responder, usarInterface } from '../../editor/estado/interface';
import { abrirProjeto } from '../../editor/estado/navegacao';
import { doc, intitular, PAINEL, passar, preparar, projeto, RELATORIO } from './base';

let ponte: PonteDeMemoria;
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); });
afterEach(() => { vi.useRealTimers(); });

describe('histórico', () => {
  it('desfaz e refaz uma mudança', () => {
    mudarDocumento(intitular('A'));
    desfazer();
    expect(projeto().titulo).toBe('Relatório de vendas');
    refazer();
    expect(projeto().titulo).toBe('A');
  });
  it('junta mudanças da mesma etiqueta feitas em menos de 1 s', async () => {
    mudarDocumento(intitular('A'), 'titulo'); await passar(900);
    mudarDocumento(intitular('AB'), 'titulo'); await passar(900);
    mudarDocumento(intitular('ABC'), 'titulo');
    expect(doc().passado).toHaveLength(1);
    await passar(1100);
    mudarDocumento(intitular('ABCD'), 'titulo');
    expect(doc().passado).toHaveLength(2);
    mudarDocumento(intitular('E'), 'outra');
    expect(doc().passado).toHaveLength(3);
  });
  it('não junta com uma mudança anterior a um desfazer', () => {
    mudarDocumento(intitular('A'), 'titulo');
    desfazer();
    mudarDocumento(intitular('B'), 'titulo');
    expect(doc().passado).toHaveLength(1);
    expect(doc().futuro).toHaveLength(0);
  });
  it('guarda 60 passos', () => {
    for (let i = 0; i < 80; i++) mudarDocumento(intitular(`t${i}`));
    expect(doc().passado).toHaveLength(60);
    for (let i = 0; i < 80; i++) desfazer();
    expect(projeto().titulo).toBe('t19');
  });
  it('ignora a função que não muda nada', () => {
    mudarDocumento(p => p);
    mudarDocumento(p => ({ ...p }));
    expect(doc().passado).toHaveLength(0);
    expect(doc().gravacao).toBe('salvo');
  });
});

describe('arraste', () => {
  it('conta como um passo e parte sempre do documento de antes', () => {
    const vistos: string[] = [];
    for (const t of ['x1', 'x2', 'x3']) arrastarDocumento(p => { vistos.push(p.titulo); return intitular(t)(p); });
    terminarArraste();
    expect(vistos).toEqual(Array(3).fill('Relatório de vendas'));
    expect(doc().passado).toHaveLength(1);
    desfazer();
    expect(projeto().titulo).toBe('Relatório de vendas');
  });
  it('cancelar devolve o documento e o que havia para refazer', () => {
    mudarDocumento(intitular('A'));
    desfazer();
    arrastarDocumento(intitular('x'));
    cancelarArraste();
    expect(projeto().titulo).toBe('Relatório de vendas');
    expect(doc().passado).toHaveLength(0);
    refazer();
    expect(projeto().titulo).toBe('A');
  });
  it('voltar ao mesmo lugar não cria passo', () => {
    arrastarDocumento(intitular('x'));
    arrastarDocumento(p => p);
    terminarArraste();
    expect(doc().passado).toHaveLength(0);
    expect(doc().arrastando).toBe(false);
  });
  it('gravar no meio do arraste não leva a posição provisória', async () => {
    mudarDocumento(intitular('A'));
    arrastarDocumento(intitular('x'));
    await Promise.all([gravarAgora(), passar(5)]);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('A');
    terminarArraste();
    await passar(1000);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('x');
  });
});

describe('gravação', () => {
  it('espera 900 ms depois da última mudança e grava uma vez', async () => {
    const salvar = vi.spyOn(ponte.projeto, 'salvar');
    mudarDocumento(intitular('A')); await passar(600);
    mudarDocumento(intitular('B')); await passar(890);
    expect(salvar).not.toHaveBeenCalled();
    expect(doc().gravacao).toBe('salvando');
    await passar(30);
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(doc().gravacao).toBe('salvo');
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('B');
  });
  it('não perde a mudança feita durante uma gravação', async () => {
    mudarDocumento(intitular('A'));
    const primeira = gravarAgora();
    mudarDocumento(intitular('B'));
    await passar(5); await primeira;
    expect(doc().gravacao).toBe('salvando');
    await passar(1000);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('B');
    expect(doc().gravacao).toBe('salvo');
  });
  it('ao trocar de projeto, grava o anterior no lugar certo', async () => {
    mudarDocumento(intitular('Mudado'));
    const abrindo = abrirProjeto(PAINEL);
    await passar(20); await abrindo;
    expect(doc().pasta).toBe(PAINEL);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('Mudado');
    expect(ponte.fingir.lerDisco(PAINEL)?.titulo).toBe('Painel do trimestre');
    expect(doc().passado).toHaveLength(0);
  });
  it('se falhar, avisa, guarda a mudança e tenta de novo', async () => {
    ponte.fingir.falharAoSalvar('O disco está cheio.');
    mudarDocumento(intitular('A'));
    await passar(1000);
    expect(doc().gravacao).toBe('falhou');
    expect(usarInterface.getState().aviso?.texto).toBe('O disco está cheio.');
    ponte.fingir.falharAoSalvar(null);
    const r = gravarAgora(); await passar(5);
    expect(await r).toBe(true);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('A');
  });
  it('se não gravar, só troca de projeto depois de perguntar', async () => {
    ponte.fingir.falharAoSalvar('O disco está cheio.');
    mudarDocumento(intitular('A'));
    const abrindo = abrirProjeto(PAINEL);
    await passar(20);
    expect(usarInterface.getState().pergunta?.titulo).toBe('Sair sem salvar?');
    responder('nao');
    expect(await abrindo).toBe(false);
    expect(doc().pasta).toBe(RELATORIO);
    expect(projeto().titulo).toBe('A');
  });
  it.each([['sim', 'Meu'], ['nao', 'De fora']] as const)('no conflito, "%s" fica com %s', async (resposta, titulo) => {
    ponte.fingir.mudarNoDisco(RELATORIO, { ...projeto(), titulo: 'De fora' });
    mudarDocumento(intitular('Meu'));
    await passar(1000);
    expect(usarInterface.getState().pergunta?.titulo).toBe('Qual versão manter?');
    responder(resposta);
    await passar(1000);
    expect(projeto().titulo).toBe(titulo);
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe(titulo);
    expect(doc().gravacao).toBe('salvo');
  });
});
