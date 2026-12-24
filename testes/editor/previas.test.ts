// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { editarElemento, novoElemento, salvarElementoEmEdicao } from '../../editor/estado/acoes';
import { carregarBiblioteca, usarBiblioteca } from '../../editor/estado/biblioteca';
import { usarConfiguracoes } from '../../editor/estado/configuracoes';
import { experimentar } from '../../editor/estado/experimento';
import { usarInterface } from '../../editor/estado/interface';
import { completarPrevia } from '../../editor/estado/previas';
import { mudarRascunho, usarRascunho } from '../../editor/estado/rascunho';
import type { ElementoDeFuncao } from '../../nucleo/tipos';
import { validarElemento } from '../../nucleo/validar';
import { passar, preparar } from './base';

let ponte: PonteDeMemoria;
const antigo: ElementoDeFuncao = { formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: 'ondas', rotulo: 'Ondas', icone: 'grafico', r: 'ondas <- function(cor = "#1f5fbf") plot(1)' };
const naBiblioteca = (nome: string) => usarBiblioteca.getState().elementos.find(e => e.nome === nome) as ElementoDeFuncao | undefined;
const noDisco = async (nome: string) => { const r = await ponte.elemento.listar(); return r.ok ? r.valor.find(e => e.nome === nome) as ElementoDeFuncao | undefined : undefined; };
beforeEach(async () => {
  vi.useFakeTimers();
  ponte = await preparar();
  usarConfiguracoes.setState(await ponte.configuracoes.ler(), true);
  await carregarBiblioteca();
});
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); });

describe('ao salvar', () => {
  beforeEach(() => { novoElemento(); usarRascunho.setState({ modo: 'funcao' }); mudarRascunho({ rotulo: 'Minha função', r: antigo.r }); });
  it('o elemento guarda o desenho que a pessoa viu', async () => {
    const teste = experimentar(); await passar(50); await teste;
    const salvar = salvarElementoEmEdicao(); await passar(50); await salvar;
    expect(naBiblioteca('minha-funcao')?.previa?.graficos[0]).toMatch(/^data:image\/svg\+xml/);
    expect(await noDisco('minha-funcao')).toMatchObject({ previa: { partes: [] } });
  });
  it('o desenho de um código anterior não serve: a biblioteca faz outro', async () => {
    const teste = experimentar(); await passar(50); await teste;
    mudarRascunho({ r: 'outra <- function(texto = "Oi") texto' });
    const salvar = salvarElementoEmEdicao(); await passar(50); await salvar;
    expect(naBiblioteca('minha-funcao')?.previa).toBeUndefined();
    usarInterface.setState({ tela: 'elementos' });
    completarPrevia(naBiblioteca('minha-funcao')!); await passar(50);
    expect(naBiblioteca('minha-funcao')?.previa?.partes).toEqual([{ tipo: 'texto', paragrafos: ['Oi'] }]);
  });
});

describe('item salvo antes de existir a prévia', () => {
  beforeEach(async () => { await ponte.elemento.salvar(antigo); await carregarBiblioteca(); usarInterface.setState({ tela: 'elementos' }); });
  it('ganha o desenho quando aparece, uma vez só, e ele fica no disco', async () => {
    completarPrevia(naBiblioteca('ondas')!); completarPrevia(naBiblioteca('ondas')!); await passar(50);
    expect(naBiblioteca('ondas')?.previa?.graficos).toHaveLength(1);
    expect((await noDisco('ondas'))?.previa?.graficos).toHaveLength(1);
    expect(ponte.fingir.experimentos()).toHaveLength(1);
    completarPrevia(naBiblioteca('ondas')!); await passar(50);
    expect(ponte.fingir.experimentos()).toHaveLength(1);
  });
  it('não roda o que a pessoa ainda não conferiu, nem o de uma pasta que não é confiável', async () => {
    completarPrevia({ ...antigo, conferir: true }); await passar(50);
    usarConfiguracoes.setState(c => ({ ...c, seguranca: { avisarProjetoDesconhecido: true, pastasConfiaveis: ['/outra'] } }));
    completarPrevia(naBiblioteca('ondas')!); await passar(50);
    expect(ponte.fingir.experimentos()).toEqual([]);
  });
  it('não toma o R da tela de criação', async () => {
    editarElemento('ondas'); await passar(0);
    completarPrevia(naBiblioteca('ondas')!); await passar(50);
    expect(ponte.fingir.experimentos()).toEqual([]);
  });
  it('uma função com erro não é tentada de novo', async () => {
    await ponte.elemento.salvar({ ...antigo, r: 'ondas <- function() stop("quebrou")' }); await carregarBiblioteca();
    completarPrevia(naBiblioteca('ondas')!); await passar(50); completarPrevia(naBiblioteca('ondas')!); await passar(50);
    expect(naBiblioteca('ondas')?.previa).toBeUndefined();
    expect(ponte.fingir.experimentos()).toHaveLength(1);
  });
});

it('uma prévia estragada ou de fora some, e o item continua valendo', () => {
  const ler = (previa: unknown) => { const r = validarElemento({ ...antigo, previa }); return r.ok ? (r.elemento as ElementoDeFuncao).previa : 'recusado'; };
  expect(ler({ partes: [], graficos: ['data:image/png;base64,AA=='] })).toEqual({ partes: [], graficos: ['data:image/png;base64,AA=='] });
  for (const ruim of [3, { partes: 'x', graficos: [] }, { partes: [], graficos: ['https://exemplo.com/a.png'] }, { partes: [], graficos: ['data:text/html,x'] }]) expect(ler(ruim)).toBeUndefined();
});
