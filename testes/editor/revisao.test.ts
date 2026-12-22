// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { iniciar } from '../../editor/iniciar';
import { excluirBlocos, podeVirarElemento, salvarBlocoComoElemento } from '../../editor/estado/acoes';
import { escolherR } from '../../editor/estado/ambiente';
import { usarBiblioteca } from '../../editor/estado/biblioteca';
import { mudarConfiguracoes } from '../../editor/estado/configuracoes';
import { arrastarDocumento, cancelarArraste, desfazer, mudarDocumento } from '../../editor/estado/documento';
import { avisar, avisarSozinho, clicarNoAviso, responder, usarInterface } from '../../editor/estado/interface';
import { irPara, receberAberto, testarTudo } from '../../editor/estado/navegacao';
import { carregarProjetos, excluirProjeto } from '../../editor/estado/projetos';
import { mudarRascunho, porRascunho, RASCUNHO_VAZIO } from '../../editor/estado/rascunho';
import { blocosSemTesteAtual, testar, usarResultados } from '../../editor/estado/resultados';
import { ligarAtalhos } from '../../editor/atalhos';
import { inserirBloco, trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { doc, escreverR, intitular, PAINEL, passar, preparar, projeto, RELATORIO } from './base';

let ponte: PonteDeMemoria, parar: () => void, testes: MockInstance<PonteDeMemoria['r']['testar']>;
const ui = usarInterface.getState, res = usarResultados.getState;
const semTeste = () => blocosSemTesteAtual(projeto(), res());
const automatico = (sim: boolean) => mudarConfiguracoes(c => ({ ...c, execucao: { ...c.execucao, testarEnquantoEscrevo: sim } }));
beforeEach(async () => {
  vi.useFakeTimers();
  ponte = await preparar();
  testes = vi.spyOn(ponte.r, 'testar');
  usarResultados.setState({ situacao: { estado: 'pronto' } });
  const i = iniciar(); await passar(10); parar = await i;
  usarInterface.setState({ tela: 'montar' });
});
afterEach(async () => { await passar(30_000); parar(); vi.useRealTimers(); });

describe('fechar a janela com um elemento por salvar', () => {
  const fechar = () => { const pronto = vi.fn(); void ponte.fingir.fechar().then(pronto); return pronto; };
  beforeEach(() => { irPara('criar-elemento'); porRascunho(RASCUNHO_VAZIO); mudarRascunho({ rotulo: 'Uma hora de trabalho' }); });

  it('pergunta antes, e "Continuar editando" mantém a janela', async () => {
    const pronto = fechar(); await passar(100);
    expect(ui().pergunta).toMatchObject({ titulo: 'Sair sem salvar?', nao: 'Continuar editando' });
    responder('nao'); await passar(100);
    expect(pronto).not.toHaveBeenCalled();
    expect(ui().tela).toBe('criar-elemento');
  });
  it('"Sair sem salvar" fecha e grava o documento', async () => {
    mudarDocumento(intitular('Gravado ao fechar'));
    const pronto = fechar(); await passar(10);
    responder('sim'); await passar(100);
    expect(pronto).toHaveBeenCalled();
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('Gravado ao fechar');
  });
  it('sem mudanças, fecha direto', async () => {
    porRascunho(RASCUNHO_VAZIO);
    const pronto = fechar(); await passar(100);
    expect(pronto).toHaveBeenCalled();
  });
});

describe('aviso automático e Desfazer', () => {
  it('espera o Desfazer sair, e só então aparece', async () => {
    const expirou = vi.fn();
    avisar('Bloco excluído', 'Desfazer', () => {}, expirou);
    avisarSozinho('Um', 'Fechar'); avisarSozinho('Dois', 'Fechar'); avisarSozinho('Um', 'Fechar');
    await passar(6900);
    expect(ui().aviso?.texto).toBe('Bloco excluído');
    expect(expirou).not.toHaveBeenCalled();
    await passar(200);
    expect(expirou).toHaveBeenCalledTimes(1);
    expect(ui().aviso?.texto).toBe('Dois');
    await passar(7000); expect(ui().aviso?.texto).toBe('Um');
    await passar(7000); expect(ui().aviso).toBeNull();
  });
  it('a ação da pessoa substitui, e o que esperava aparece depois do clique', () => {
    const expirou = vi.fn();
    avisar('Projeto excluído', 'Desfazer', () => {}, expirou);
    avisarSozinho('Automático', 'Fechar');
    avisar('Cópia criada', 'Fechar');
    expect(expirou).toHaveBeenCalledTimes(1);
    clicarNoAviso();
    expect(ui().aviso?.texto).toBe('Automático');
  });
  it('o que deixou de valer durante a espera não aparece', async () => {
    let vale = true;
    avisar('Bloco excluído', 'Desfazer');
    avisarSozinho('Velho', 'Fechar', undefined, { vale: () => vale });
    vale = false;
    await passar(7100);
    expect(ui().aviso).toBeNull();
  });
  it('excluir o aberto, com cópia diferente no próximo: a pasta fica até o fim do prazo', async () => {
    const e = usarBiblioteca.getState().elementos.find(x => x.tipo === 'html')!, p = structuredClone(ponte.fingir.lerDisco(PAINEL)!) as Projeto;
    p.secoes[0]!.blocos.push({ tipo: 'elemento', id: 'zz1', modelo: e.nome, campos: {}, copia: { html: '<p>antigo</p>', css: '' }, moldura: { x: 1, y: 1, largura: 20, altura: 20, alturaAutomatica: false } });
    ponte.fingir.mudarNoDisco(PAINEL, p);
    const c = carregarProjetos(); await passar(10); await c;
    const x = excluirProjeto(RELATORIO); await passar(500); await x;
    expect(doc().pasta).toBe(PAINEL);
    expect(ui().aviso?.botao).toBe('Desfazer');
    expect(ponte.fingir.lerDisco(RELATORIO)).toBeDefined();
    await passar(7000);
    expect(ponte.fingir.lerDisco(RELATORIO)).toBeUndefined();
    expect(ui().aviso?.texto).toContain('diferente na biblioteca');
  });
  it('o resultado de Testar substitui o Desfazer de antes do clique, mas não o de depois', async () => {
    avisar('Bloco excluído', 'Desfazer');
    testarTudo(); await passar(200);
    expect(ui().aviso?.texto).toBe('1 bloco com erro');
    testarTudo();
    avisar('Outro bloco excluído', 'Desfazer');
    await passar(200);
    expect(ui().aviso?.texto).toBe('Outro bloco excluído');
  });
});

describe('sem o R', () => {
  it('não testa sozinho nem tira o Desfazer; quando o R volta, roda o que ficou', async () => {
    ponte.fingir.semR(true);
    excluirBlocos(['b7']);
    await passar(5000);
    expect(testes).not.toHaveBeenCalled();
    expect(ui().aviso?.texto).toBe('Bloco excluído');
    ponte.fingir.semR(false);
    await passar(1000);
    expect(testes).toHaveBeenCalledTimes(1);
  });
});

describe('escolher outro R', () => {
  it('as configurações continuam sendo gravadas depois', async () => {
    await escolherR();
    await automatico(false);
    expect(ui().aviso).toBeNull();
    expect(await ponte.configuracoes.ler()).toMatchObject({ r: { caminho: '/usr/bin/Rscript' }, execucao: { testarEnquantoEscrevo: false } });
  });
  it('a ponte de memória recusa caminho que não veio da janela do sistema, como o app', async () => {
    const c = await ponte.configuracoes.ler();
    expect(await ponte.configuracoes.salvar({ ...c, r: { ...c.r, caminho: '/tmp/R' } })).toMatchObject({ ok: false });
    expect(await ponte.configuracoes.salvar({ ...c, execucao: { ...c.execucao, tempoLimitePadrao: 300 } })).toMatchObject({ ok: false });
  });
});

describe('"Testar enquanto escrevo" desligado', () => {
  beforeEach(() => automatico(false));
  const abrirSemResultados = async () => { const r = await ponte.projeto.abrir(PAINEL); if (r.ok && r.valor.situacao === 'aberto') receberAberto({ ...r.valor.aberto, resultados: {} }); };

  it('nada roda sozinho: abrir sem resultados, digitar, excluir, desfazer', async () => {
    await abrirSemResultados(); await passar(5000);
    expect(semTeste().length).toBeGreaterThan(0);
    const [id] = semTeste();
    mudarDocumento(escreverR(id!, '1 + 1')); await passar(5000);
    desfazer(); await passar(5000);
    excluirBlocos([id!]); await passar(5000);
    expect(testes).not.toHaveBeenCalled();
    testarTudo(); await passar(500);
    expect(testes).toHaveBeenCalledTimes(1);
    expect(semTeste()).toEqual([]);
  });
  it('mudar um código marca os seguintes como antigos, até o próximo teste', async () => {
    mudarDocumento(escreverR('b7', 'mean(vendas) * 2'));
    expect(res().alterados).toEqual({ b7: true });
    expect(res().antigos).toEqual({ b7: true, b8: true, b9: true });
    testarTudo(); await passar(500);
    expect(res()).toMatchObject({ alterados: {}, antigos: {} });
  });
  it('ligar de novo roda o que ficou para trás', async () => {
    mudarDocumento(escreverR('b8', 'max(vendas)')); await passar(3000);
    await automatico(true); await passar(1000);
    expect(testes).toHaveBeenCalledTimes(1);
    expect(semTeste()).toEqual([]);
  });
  it('mudar o tempo limite tira a mensagem que cita o limite antigo', () => {
    usarResultados.setState(s => ({ porBloco: { ...s.porBloco, b7: { status: 'tempo', saida: [], avisos: [], erros: [], graficos: [] } } }));
    mudarDocumento(p => trocarBloco(p, 'b7', b => ({ ...b, tempoLimite: 30 } as Bloco)));
    expect(res().alterados).toEqual({ b7: true });
  });
});

it('desfazer um código esconde a saída da versão desfeita até o teste', async () => {
  mudarDocumento(escreverR('b8', 'max(vendas)')); await passar(3000);
  expect(res().porBloco['b8']?.saida).toEqual(['[1] 35']);
  desfazer();
  expect(res().alterados).toEqual({ b8: true });
  await passar(1000);
  expect(res()).toMatchObject({ alterados: {}, porBloco: { b8: { status: 'erro' } } });
});

describe('Salvar como elemento', () => {
  it('não vale para imagem nem forma, por nenhum caminho', async () => {
    mudarDocumento(p => inserirBloco(p, { tipo: 'imagem', id: 'im1', arquivo: 'imagens/foto.png' }, { secao: p.secoes[0]!.id, indice: 0 }));
    const antes = usarBiblioteca.getState().elementos.length;
    await salvarBlocoComoElemento('im1');
    expect(usarBiblioteca.getState().elementos).toHaveLength(antes);
    expect((['texto', 'codigo', 'tabela', 'elemento', 'imagem', 'forma'] as const).filter(tipo => podeVirarElemento({ tipo } as Bloco))).toEqual(['texto', 'codigo', 'tabela', 'elemento']);
  });
});

describe('gravação durante um arraste cancelado', () => {
  const arrastar = () => arrastarDocumento(intitular('no meio'));
  it('volta a "salvo" se terminou, e fica em "salvando" se falta', async () => {
    mudarDocumento(intitular('Mudança')); arrastar();
    cancelarArraste(); expect(doc().gravacao).toBe('salvando');
    arrastar(); await passar(2000); cancelarArraste();
    expect(ponte.fingir.lerDisco(RELATORIO)?.titulo).toBe('Mudança');
    expect(doc()).toMatchObject({ gravacao: 'salvo', projeto: { titulo: 'Mudança' } });
  });
  it('a falha continua à vista', async () => {
    ponte.fingir.falharAoSalvar('Disco cheio.');
    mudarDocumento(intitular('Mudança')); arrastar(); await passar(2000); cancelarArraste();
    expect(doc().gravacao).toBe('falhou');
    ponte.fingir.falharAoSalvar(null);
  });
});

it('Backspace e Delete em um controle do painel não excluem o bloco', () => {
  const desligar = ligarAtalhos();
  document.body.innerHTML = '<div class="rd-corpo rd-corpo--painel"><input type="range"><button></button></div>';
  usarInterface.setState({ selecao: ['b1'] });
  const n = projeto().secoes[0]!.blocos.length;
  for (const alvo of document.querySelectorAll('input, button')) for (const key of ['Backspace', 'Delete']) alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  expect(projeto().secoes[0]!.blocos).toHaveLength(n);
  desligar(); document.body.replaceChildren();
});
it.each(['projeto', 'pedido'])('descarta aviso enfileirado ao trocar de %s', async troca => {
  await automatico(false);
  testarTudo(); avisar('Excluído', 'Desfazer'); await passar(200);
  if (troca === 'pedido') await testar();
  else {
    const r = await ponte.projeto.abrir(PAINEL);
    if (!r.ok || r.valor.situacao !== 'aberto') throw Error();
    receberAberto(r.valor.aberto);
  }
  await passar(7000);
  expect(ui().aviso?.botao).not.toBe('Mostrar');
});
it('religar o automático espera o manual terminar', async () => {
  await automatico(false);
  testes.mockRestore();
  const executar = ponte.r.testar;
  testes = vi.spyOn(ponte.r, 'testar').mockImplementationOnce(async pedido => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return executar(pedido);
  });
  testarTudo(); await automatico(true); await passar(800);
  expect(testes).toHaveBeenCalledTimes(1);
  await passar(1700);
  expect(res().testando).toBe(false);
  expect(semTeste()).toEqual([]);
  expect(testes).toHaveBeenCalledTimes(1);
});
