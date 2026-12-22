// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { escolherR, instalar, pendenciaDe, receberInstalacao, usarAmbiente, verificarAmbiente } from '../../editor/estado/ambiente';
import { caminhoCurto } from '../../editor/configuracoes/caminho-curto';
import { etapasDoPdf } from '../../editor/janelas/GerarPdf';
import { etapasDaPreparacao } from '../../editor/telas/PrimeiroUso';
import { passar, preparar } from './base';

let ponte: PonteDeMemoria, parar: () => void;
const ler = usarAmbiente.getState, situacoes = () => etapasDaPreparacao(ler()).map(e => e.situacao);
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); usarAmbiente.setState(usarAmbiente.getInitialState(), true); parar = ponte.ambiente.aoInstalar(receberInstalacao); });
afterEach(() => { parar(); vi.useRealTimers(); });

describe('preparar o R', () => {
  it('do zero até pronto', async () => {
    ponte.fingir.semR(true); await verificarAmbiente();
    expect(pendenciaDe(ler().ambiente)).toBe('r');
    expect(situacoes()).toEqual(['agora', 'esperando', 'esperando']);
    await instalar('r'); expect(ler().instalando?.fracao).toBe(0.45);
    await passar(2000);
    expect(ler().instalando).toBeNull();
    expect(pendenciaDe(ler().ambiente)).toBe('pacotes');
    expect(situacoes()).toEqual(['feita', 'agora', 'esperando']);
    await instalar('pacotes'); await passar(2000);
    expect(pendenciaDe(ler().ambiente)).toBeNull();
    expect(situacoes()).toEqual(['feita', 'feita', 'feita']);
  });
  it('a falha guarda a causa e o comando, e tentar de novo a apaga', async () => {
    ponte.fingir.semR(true); await verificarAmbiente();
    ponte.fingir.falharAoInstalar({ mensagem: 'Sem internet.', comando: 'rig add release' });
    await instalar('r'); await passar(2000);
    expect(ler().falha).toMatchObject({ passo: 'r', mensagem: 'Sem internet.', comando: 'rig add release' });
    expect(etapasDaPreparacao(ler())[0]).toMatchObject({ situacao: 'falhou', detalhe: 'Sem internet.' });
    await instalar('r');
    expect(ler().falha).toBeNull();
  });
  it('dois cliques instalam uma vez só', async () => {
    const espiao = vi.spyOn(ponte.ambiente, 'instalar');
    await Promise.all([instalar('r'), instalar('r')]);
    expect(espiao).toHaveBeenCalledTimes(1);
  });
  it('verificações ao mesmo tempo abrem um processo só', async () => {
    const espiao = vi.spyOn(ponte.ambiente, 'verificar');
    await Promise.all([verificarAmbiente(), verificarAmbiente()]);
    expect(espiao).toHaveBeenCalledTimes(1);
  });
  it('desistir de escolher o R não vira erro', async () => {
    vi.spyOn(ponte.ambiente, 'escolherR').mockResolvedValue({ ok: false, codigo: 'cancelado', mensagem: 'x' });
    expect(await escolherR()).toBeNull();
    expect(ler().falha).toBeNull();
  });
  it('R e pacotes instalados sem resposta: o teste aparece como falho', async () => {
    const a = (await verificarAmbiente())!;
    usarAmbiente.setState({ ambiente: { ...a, sessaoOk: false, completo: false } });
    expect(situacoes()).toEqual(['feita', 'feita', 'falhou']);
  });
});

it('etapas do PDF: feitas, a que falhou com a mensagem e as que faltam', () => {
  expect(etapasDoPdf({ etapa: 2, situacao: 'erro', mensagem: 'objeto não encontrado' })).toMatchObject([{ situacao: 'feita' }, { situacao: 'falhou', detalhe: 'objeto não encontrado' }, { situacao: 'esperando' }, { situacao: 'esperando' }]);
  expect(etapasDoPdf({ etapa: 4, situacao: 'pronto' }).every(e => e.situacao === 'feita')).toBe(true);
});

it.each([['/home/ana/Documentos/RDarter', 'Documentos/RDarter'], ['C:\\Users\\Ana\\Documents\\RDarter', 'Documents/RDarter'], ['/mnt/dados/r', '/mnt/dados/r']])('caminho curto de %s', (a, b) => expect(caminhoCurto(a)).toBe(b));
