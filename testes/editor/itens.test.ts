// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { corParaR } from '../../editor/cor/origem';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { adicionarPagina, editarElemento, editarFuncaoDoBloco, excluirDaBiblioteca, exportarItem, importar, inserirElemento, novoElemento, salvarElementoEmEdicao } from '../../editor/estado/acoes';
import { carregarBiblioteca, usarBiblioteca } from '../../editor/estado/biblioteca';
import { desfazer, mudarDocumento } from '../../editor/estado/documento';
import { experimentar, itemDoRascunho, usarExperimento } from '../../editor/estado/experimento';
import { clicarNoAviso, responder, selecionar, usarInterface } from '../../editor/estado/interface';
import { mudarRascunho, usarRascunho } from '../../editor/estado/rascunho';
import { observarExecucao, usarResultados } from '../../editor/estado/resultados';
import { mudarBloco } from '../../editor/painel/mudar-bloco';
import { limparResultado } from '../../editor/folhas/documento-em-sombra';
import { variaveisAntesDe } from '../../nucleo/item';
import { removerBlocos } from '../../nucleo/secoes';
import type { BlocoItem, ElementoDeFuncao } from '../../nucleo/tipos';
import { escreverR, passar, preparar, projeto } from './base';

const ondas: ElementoDeFuncao = { formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: 'ondas', rotulo: 'Ondas', icone: 'grafico', r: 'ondas <- function(cor = "#1f5fbf", sorteio = 1L) plot(1)' };
const arquivo = (nome: string, texto: string) => ({ name: nome, arrayBuffer: async () => new TextEncoder().encode(texto).buffer }) as unknown as File;
const novoItem = () => { novoElemento(); usarRascunho.setState({ modo: 'funcao' }); };
let ponte: PonteDeMemoria, parar: () => void;
const ui = () => usarInterface.getState(), aviso = () => ui().aviso?.texto, itens = () => projeto().secoes.flatMap(s => s.blocos).filter((b): b is BlocoItem => b.tipo === 'item');
const res = () => usarResultados.getState(), pedidos = () => ponte.fingir.testesPedidos();
beforeEach(async () => {
  vi.useFakeTimers();
  ponte = await preparar();
  await ponte.elemento.salvar(ondas);
  await carregarBiblioteca();
  parar = observarExecucao();
  await passar(0);
  selecionar([], projeto().secoes[0]!.id);
});
afterEach(async () => { parar(); await vi.runAllTimersAsync(); vi.useRealTimers(); });

describe('no documento', () => {
  it('entra em fluxo e em página livre, e só ele roda', async () => {
    inserirElemento(ondas); await passar(400);
    expect(itens()[0]).toMatchObject({ modelo: 'ondas', r: ondas.r, valores: {} });
    expect(pedidos()).toEqual([[itens()[0]!.id]]);
    expect(res().porBloco[itens()[0]!.id]?.graficos).toHaveLength(1);
    adicionarPagina('livre'); inserirElemento(ondas); await passar(400);
    expect(itens()).toHaveLength(2);
    expect(itens()[1]!.moldura).toBeTruthy();
    desfazer(); expect(itens()).toHaveLength(1);
  });
  it('mudar um ajuste mantém o desenho antigo na tela, junta os passos e não refaz os códigos', async () => {
    inserirElemento(ondas); await passar(400);
    const { id } = itens()[0]!, antes = res().porBloco[id];
    for (const sorteio of [2, 3, 4]) mudarBloco(id, { valores: { sorteio } }, 'valor:sorteio');
    expect(res().porBloco[id]).toBe(antes);
    expect(res().alterados[id]).toBeUndefined();
    expect(res().antigos[id]).toBe(true);
    await passar(400);
    expect(pedidos()).toHaveLength(2);
    expect(res().antigos[id]).toBeUndefined();
    expect(res().porBloco[id]?.graficos).not.toEqual(antes!.graficos);
    desfazer(); expect(itens()[0]!.valores).toEqual({});
  });
  it('uma mudança no meio do teste espera o fim dele, sem derrubar o R', async () => {
    inserirElemento(ondas); await passar(400);
    const { id } = itens()[0]!, testes = vi.spyOn(ponte.r, 'testar');
    mudarBloco(id, { valores: { sorteio: 7 } }); await passar(301);
    expect(testes).toHaveBeenCalledTimes(1);
    mudarBloco(id, { valores: { sorteio: 8 } });
    await passar(5);
    expect(testes).toHaveBeenCalledTimes(1);
    await passar(1000);
    expect(testes.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(res().antigos[id]).toBeUndefined();
    const meu = testes.mock.calls.at(-1)![0].projeto.secoes.flatMap(s => s.blocos).find(b => b.id === id) as BlocoItem;
    expect(meu.valores).toEqual({ sorteio: 8 });
  });
  it('só os itens depois do código mudado são refeitos com ele', async () => {
    const codigos = projeto().secoes[0]!.blocos.filter(b => b.tipo === 'codigo');
    inserirElemento(ondas, { secao: projeto().secoes[0]!.id, indice: 0 }); inserirElemento(ondas, { secao: projeto().secoes[0]!.id, indice: projeto().secoes[0]!.blocos.length });
    await passar(600);
    const [antes, depois] = itens();
    mudarDocumento(escreverR(codigos.at(-1)!.id, '1 + 1'));
    expect(res().antigos[antes!.id]).toBeUndefined();
    expect(res().antigos[depois!.id]).toBe(true);
  });
  it('apagar um item não refaz nada', async () => {
    inserirElemento(ondas); await passar(400);
    const n = pedidos().length;
    mudarDocumento(p => removerBlocos(p, [itens()[0]!.id])); await passar(2000);
    expect(pedidos()).toHaveLength(n);
  });
  it('sugere as variáveis criadas antes', () => {
    const { id } = projeto().secoes[0]!.blocos.at(-1)!;
    expect(variaveisAntesDe(projeto(), id)).toContain('vendas');
    expect(variaveisAntesDe(projeto(), projeto().secoes[0]!.blocos[0]!.id)).toEqual([]);
  });
});

describe('na biblioteca', () => {
  const nova = `${ondas.r}\nondas <- function(cor = "#1f5fbf", linhas = 3) plot(1)`;
  it('a função nova não muda o documento até a pessoa pedir, e mantém os ajustes que ainda existem', async () => {
    inserirElemento(ondas); await passar(400);
    const { id } = itens()[0]!;
    mudarBloco(id, { valores: { cor: '#ff0000', sorteio: 9 } }); await passar(400);
    editarFuncaoDoBloco(itens()[0]!);
    expect(usarRascunho.getState()).toMatchObject({ modo: 'funcao', nome: 'ondas' });
    mudarRascunho({ r: nova });
    await salvarElementoEmEdicao();
    expect(itens()[0]!.r).toBe(ondas.r);
    expect(aviso()).toContain('ainda usa a função anterior');
    clicarNoAviso();
    expect(itens()[0]).toMatchObject({ r: nova, valores: { cor: '#ff0000' } });
    expect(itens()[0]!.valores).not.toHaveProperty('sorteio');
  });
  it('sem o item na biblioteca, a função do documento abre como item novo', async () => {
    inserirElemento(ondas);
    excluirDaBiblioteca('ondas');
    expect(aviso()).toContain('O documento manteve as cópias');
    editarFuncaoDoBloco(itens()[0]!);
    expect(usarRascunho.getState()).toMatchObject({ modo: 'funcao', nome: null, sujo: true, rascunho: { rotulo: 'Ondas', r: ondas.r } });
  });
  it('exporta um arquivo .R que o próprio app lê de volta', async () => {
    await exportarItem('ondas');
    expect(aviso()).toBe('Item salvo em “Ondas.R”');
    expect(ponte.fingir.exportado()).toMatch(/^# Item do RDarter: Ondas\n# Ícone: grafico\nondas <- function/);
  });
});

describe('importado de um arquivo', () => {
  beforeEach(() => importar([arquivo('moldura.R', 'moldura <- function(texto = "a") caixa(texto)')]));
  const importado = () => usarBiblioteca.getState().elementos.find((e): e is ElementoDeFuncao => e.tipo === 'funcao' && e.nome !== 'ondas')!;
  it('não entra no documento nem roda antes da confirmação', async () => {
    expect(importado()).toMatchObject({ rotulo: 'Moldura', conferir: true });
    inserirElemento(importado()); await passar(1000);
    expect(ui().pergunta?.titulo).toBe('Você confia em “Moldura”?');
    expect([itens().length, pedidos().length]).toEqual([0, 0]);
    responder('nao'); await passar(1000);
    expect([itens().length, pedidos().length, importado().conferir]).toEqual([0, 0, true]);
    inserirElemento(importado()); responder('sim'); await passar(1000);
    expect([itens().length, importado().conferir]).toEqual([1, undefined]);
  });
  it('salvar sem aceitar mantém a marca', async () => {
    editarElemento(importado().nome);
    expect(usarRascunho.getState().conferir).toBe(true);
    mudarRascunho({ icone: 'planta' });
    await salvarElementoEmEdicao();
    expect(importado()).toMatchObject({ icone: 'planta', conferir: true });
  });
});

describe('tela Criar item', () => {
  it('abre com um exemplo que funciona e salva em Meus elementos', async () => {
    novoItem();
    const pronto = experimentar(); await passar(20); await pronto;
    expect(usarExperimento.getState().resultado?.graficos).toHaveLength(1);
    mudarRascunho({ rotulo: 'Minhas ondas', icone: 'planta' });
    await salvarElementoEmEdicao();
    expect(usarBiblioteca.getState().elementos.at(-1)).toMatchObject({ tipo: 'funcao', nome: 'minhas-ondas', icone: 'planta' });
    expect(aviso()).toBe('Item salvo em Meus elementos');
  });
  it('dá um exemplo ao ajuste que pede uma variável, e a pessoa pode apagar', () => {
    novoItem();
    mudarRascunho({ r: 'f <- function(dados) dados' });
    expect(itemDoRascunho().valores).toEqual({ dados: 'mtcars' });
    mudarRascunho({ valores: { dados: '' } });
    expect(itemDoRascunho().valores).toEqual({ dados: '' });
  });
  it('sem função no código, explica e não chama o R nem salva', async () => {
    novoItem(); mudarRascunho({ r: 'x <- 1' });
    await experimentar();
    expect(usarExperimento.getState().mensagem).toContain('function');
    expect(ponte.fingir.experimentos()).toEqual([]);
    const n = usarBiblioteca.getState().elementos.length;
    await salvarElementoEmEdicao();
    expect(usarBiblioteca.getState().elementos).toHaveLength(n);
  });
});

it('a cor vai para o R em hexadecimal, com transparência', () => expect(['rgba(255, 0, 0, 0.5)', '#abc', 'tomato'].map(corParaR)).toEqual(['#ff000080', '#aabbcc', '#ff6347']));
it('o HTML que a função devolve é limpo antes de chegar à tela', () => {
  const limpo = limparResultado({ status: 'ok', saida: [], avisos: [], erros: [], graficos: [], partes: [{ tipo: 'html', html: '<b onclick="x()">oi</b><script>perigo</script>', css: '' }] });
  expect(limpo.partes![0]).toMatchObject({ html: '<b>oi</b>' });
});
