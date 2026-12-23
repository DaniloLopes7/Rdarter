// @vitest-environment jsdom
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Modelos } from '../../editor/projetos/Modelos';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { rodarR } from '../../editor/dev/r-simulado';
import { mudarDocumento } from '../../editor/estado/documento';
import { clicarNoAviso, responder, usarInterface } from '../../editor/estado/interface';
import { abrirProjeto, receberAberto } from '../../editor/estado/navegacao';
import { carregarProjetos, duplicarProjeto, excluirProjeto, usarProjetos } from '../../editor/estado/projetos';
import { modelosProntos } from '../../editor/projetos/modelos-prontos';
import { filtrarPorTitulo, quandoEditou, resumoDoAberto, situacaoDe, textoDasPaginas } from '../../editor/projetos/resumo';
import { doc, intitular, PAINEL, passar, preparar, projeto, RELATORIO } from './base';
import { blocosDesatualizados } from '../../editor/estado/copias';
import { corpoDoDocumento, limparBloco } from '../../editor/folhas/documento-em-sombra';
import { escapar, limparCss } from '../../nucleo/elemento';
import { ELEMENTOS_DO_APP } from '../../nucleo/modelos';

vi.mock('../../editor/folhas/MiniaturaDoDocumento', () => ({ MiniaturaDoDocumento: () => null }));
let ponte: PonteDeMemoria;
const titulos = () => usarProjetos.getState().lista?.map(p => p.titulo) ?? [];
beforeEach(async () => { vi.useFakeTimers(); ponte = await preparar(); usarProjetos.setState(usarProjetos.getInitialState(), true); const c = carregarProjetos(); await passar(10); await c; });
afterEach(() => { vi.useRealTimers(); });

describe('excluir projeto', () => {
  it('tira da lista na hora e do disco só depois do prazo', async () => {
    await excluirProjeto(PAINEL);
    expect(titulos()).not.toContain('Painel do trimestre');
    expect(ponte.fingir.lerDisco(PAINEL)).toBeDefined();
    await passar(20_000);
    expect(ponte.fingir.lerDisco(PAINEL)).toBeUndefined();
  });
  it('Desfazer devolve no mesmo lugar e nada sai do disco', async () => {
    const antes = titulos();
    await excluirProjeto(PAINEL);
    clicarNoAviso(); await passar(20_000);
    expect(titulos()).toEqual(antes);
    expect(ponte.fingir.lerDisco(PAINEL)).toBeDefined();
  });
  it('reler a lista durante o prazo não traz o excluído de volta', async () => {
    await excluirProjeto(PAINEL);
    const c = carregarProjetos(); await passar(10); await c;
    expect(titulos()).not.toContain('Painel do trimestre');
  });
  it('excluir o aberto abre outro, e Desfazer reabre com o que não estava gravado', async () => {
    mudarDocumento(intitular('Meu título'));
    const e = excluirProjeto(RELATORIO); await passar(50); await e;
    expect(projeto().titulo).not.toBe('Meu título');
    clicarNoAviso(); await passar(100);
    expect(projeto().titulo).toBe('Meu título');
  });
  it('se a pessoa abriu outro projeto depois de excluir, Desfazer não troca o documento dela', async () => {
    const e = excluirProjeto(RELATORIO); await passar(50); await e;
    const outro = usarProjetos.getState().lista!.find(p => p.pasta !== doc().pasta)!;
    const a = abrirProjeto(outro.pasta); await passar(50); await a;
    if (usarInterface.getState().aviso) { clicarNoAviso(); await passar(100); }
    expect(doc().pasta).toBe(outro.pasta);
  });
});

it('duplicar o aberto leva na cópia o que ainda não estava gravado', async () => {
  mudarDocumento(intitular('Mudado agora'));
  const d = duplicarProjeto(RELATORIO); await passar(50); await d;
  expect(titulos()).toContain('Mudado agora (cópia)');
});

describe('projeto desconhecido', () => {
  beforeEach(() => ponte.fingir.desconhecido(PAINEL));
  it('não abre nem roda nada antes da resposta, e Cancelar mantém o atual', async () => {
    const a = abrirProjeto(PAINEL); await passar(20);
    expect(usarInterface.getState().pergunta).toMatchObject({ nao: 'Cancelar', sim: 'Confiar e abrir', outra: { texto: 'Abrir sem rodar' } });
    expect(doc().pasta).toBe(RELATORIO);
    responder('nao'); expect(await a).toBe(false);
    expect(doc().pasta).toBe(RELATORIO);
  });
  it('Abrir sem rodar mantém a proteção; Confiar a retira', async () => {
    let a = abrirProjeto(PAINEL); await passar(20);
    usarInterface.getState().pergunta!.outra!.aoClicar(); await passar(50); await a;
    expect(doc()).toMatchObject({ pasta: PAINEL, semRodar: true });
    a = abrirProjeto(RELATORIO); await passar(50); await a;
    a = abrirProjeto(PAINEL); await passar(20);
    responder('sim'); await passar(50); await a;
    expect(doc()).toMatchObject({ pasta: PAINEL, semRodar: false });
  });
});

describe('textos da lista', () => {
  const agora = new Date(2026, 11, 21, 0, 5);
  it.each([
    [new Date(2026, 11, 21, 0, 1), 'Editado hoje'], [new Date(2026, 11, 20, 23, 59), 'Editado ontem'],
    [new Date(2026, 11, 14, 12), 'Editado em 14 de dezembro'], [new Date(2025, 11, 14, 12), 'Editado em 14 de dezembro de 2025'],
  ])('%s', (d, texto) => expect(quandoEditou(d.toISOString(), agora)).toBe(texto));
  it('data ilegível não vira texto errado', () => expect(quandoEditou('ontem')).toBe(''));
  it('situação', () => {
    expect(situacaoDe({ erros: 2, blocosR: 3, testado: true }).texto).toBe('2 erros');
    expect(situacaoDe({ erros: 0, blocosR: 3, testado: false }).texto).toBe('Não testado');
    expect(situacaoDe({ erros: 0, blocosR: 0, testado: false }).texto).toBe('Pronto');
    expect(textoDasPaginas(1)).toBe('1 página');
  });
  it('busca sem acento nem maiúscula; vazia mostra tudo', () => {
    const l = [{ titulo: 'Relatório' }, { titulo: 'Painel' }];
    expect(filtrarPorTitulo(l, ' RELATORIO ')).toEqual([l[0]]);
    expect(filtrarPorTitulo(l, '  ')).toBe(l);
  });
  it('código alterado depois do teste conta como não testado', () => {
    const porBloco = rodarR(projeto()), id = Object.keys(porBloco)[0]!;
    expect(resumoDoAberto(RELATORIO, projeto(), { porBloco, alterados: {} }, 0).testado).toBe(true);
    expect(resumoDoAberto(RELATORIO, projeto(), { porBloco, alterados: { [id]: true } }, 0).testado).toBe(false);
  });
});

it('Desfazer preserva o provisório se a gravação falha', async () => {
  const e = excluirProjeto(RELATORIO); await passar(50); await e;
  mudarDocumento(intitular('Ainda na memória'));
  ponte.fingir.falharAoSalvar('Disco cheio');
  clicarNoAviso(); await passar(100);
  expect(projeto().titulo).toBe('Ainda na memória');
  expect(usarProjetos.getState().lista?.some(p => p.pasta === RELATORIO)).toBe(true);
});
it('duplicação em curso respeita o Desfazer de outra exclusão', async () => {
  const outra = usarProjetos.getState().lista!.find(p => p.pasta !== RELATORIO && p.pasta !== PAINEL)!;
  const d = duplicarProjeto(PAINEL);
  await excluirProjeto(outra.pasta); await passar(50); await d;
  expect(usarInterface.getState().aviso?.botao).toBe('Desfazer');
  clicarNoAviso(); await passar(8000);
  expect(ponte.fingir.lerDisco(outra.pasta)).toBeDefined();
});

it('mantém os avisos de abertura separados até a pessoa fechar', async () => {
  receberAberto({ pasta: RELATORIO, projeto: projeto(), resultados: {}, semRodar: false, marca: '1', avisos: ['Primeiro', 'Segundo'] });
  await passar(20_000);
  expect(usarInterface.getState().aviso?.texto).toBe('Primeiro\nSegundo');
  clicarNoAviso();
  expect(usarInterface.getState().aviso).toBeNull();
});


it('preserva os grupos, os gráficos e as cópias sem par na biblioteca',()=>{
  expect(modelosProntos.map(m=>m.grupo)).toEqual(['Básicos','Profissionais','Artísticos'].flatMap(g=>Array(g==='Artísticos'?10:4).fill(g)));
  for(const {projeto,resultados,chave} of modelosProntos){
    const html=corpoDoDocumento({projeto,resultados,elementos:[],pasta:null},[0]);
    if(!['branco','artigo','exercicios','proposta','revista'].includes(chave)) expect(html).toContain('.png');
    expect(blocosDesatualizados(projeto,ELEMENTOS_DO_APP)).toEqual([]);
    for(const b of projeto.secoes.flatMap(s=>s.blocos)) if(b.tipo==='elemento' && b.modelo.startsWith('rdarter-')){
      expect(limparBloco(b)).toEqual(b);
      expect(limparCss(b.copia!.css)).toEqual(b.copia!.css);
      for(const valor of Object.values(b.campos)) expect(corpoDoDocumento({projeto,resultados,elementos:[],pasta:null})).toContain(escapar(valor));
    }
  }
});

it('cada grupo mostra todos os seus modelos', () => {
  const caixa = document.createElement('div');
  const raiz = createRoot(caixa);
  const escolher = (nome: string) => flushSync(() => {
    const botoes = caixa.querySelectorAll('button');
    [...botoes].find(b => b.textContent === nome)!.click();
  });
  const nomes = () => [...caixa.querySelectorAll('.rd-modelo strong')].map(b => b.textContent);
  try {
    flushSync(() => raiz.render(createElement(Modelos)));
    escolher('Artísticos');
    const inicio = nomes();
    expect(inicio).toHaveLength(10);
    expect(inicio[0]).toBe('Maré da meia-noite');
    escolher('Profissionais');
    expect(nomes()).toHaveLength(4);
    escolher('Básicos');
    expect(nomes()[0]).toBe('Em branco');
    escolher('Artísticos');
    expect(nomes()).toEqual(inicio);
  } finally {
    raiz.unmount();
  }
});
