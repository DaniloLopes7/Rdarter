// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { carregarBiblioteca, excluirElemento, usarBiblioteca } from '../../editor/estado/biblioteca';
import { usarConfiguracoes } from '../../editor/estado/configuracoes';
import { acompanharAgentes, conferirProjeto } from '../../editor/estado/de-fora';
import { desfazer, gravarAgora, mudarDocumento } from '../../editor/estado/documento';
import { clicarNoAviso, usarInterface } from '../../editor/estado/interface';
import { todosOsBlocos } from '../../nucleo/blocos';
import type { PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import type { Projeto } from '../../nucleo/tipos';
import { doc, escreverR, intitular, passar, preparar, projeto, RELATORIO } from './base';

let p: PonteDeMemoria, parar = () => {};
const doAgente = (f: (p: Projeto) => Projeto) => p.fingir.mudarNoDisco(RELATORIO, f(projeto()));
beforeEach(async () => {
  p = await preparar();
  const c = await p.configuracoes.ler();
  usarConfiguracoes.setState({ ...c, agentes: true }, true);
  vi.useFakeTimers();
  parar = acompanharAgentes();
});
afterEach(() => { parar(); vi.useRealTimers(); });

it('a janela aberta recebe o que o agente gravou, e desfazer traz de volta', async () => {
  const antes = projeto().titulo;
  doAgente(intitular('Do agente'));
  await passar(2500);
  expect(projeto().titulo).toBe('Do agente');
  expect(doc().gravacao).toBe('salvo');
  expect(usarInterface.getState().aviso).toMatchObject({ texto: 'Um agente mudou o documento', botao: 'Desfazer' });
  clicarNoAviso();
  expect(projeto().titulo).toBe(antes);
  // A marca é a nova: gravar o desfazer não vira conflito.
  expect(await Promise.all([gravarAgora(), passar(50)]).then(r => r[0])).toBe(true);
});
it('com algo por gravar, não troca o documento: quem decide é a pessoa', async () => {
  doAgente(intitular('Do agente'));
  mudarDocumento(intitular('Da pessoa'));
  expect(await conferirProjeto()).toBe(false);
  expect(projeto().titulo).toBe('Da pessoa');
});
it('o relógio só existe com a chave ligada', () => {
  expect(vi.getTimerCount()).toBe(1);
  usarConfiguracoes.setState({ agentes: false });
  expect(vi.getTimerCount()).toBe(0);
  usarConfiguracoes.setState({ agentes: true });
  expect(vi.getTimerCount()).toBe(1);
  parar();
  expect(vi.getTimerCount()).toBe(0);
});
it('com a chave desligada, a janela não pergunta nada', async () => {
  usarConfiguracoes.setState(c => ({ ...c, agentes: false }));
  const marca = vi.spyOn(p.projeto, 'marca');
  doAgente(intitular('Do agente'));
  await passar(10_000);
  expect(marca).not.toHaveBeenCalled();
});
it('fecha o editor de texto só quando o bloco aberto mudou', async () => {
  const blocos = todosOsBlocos(projeto()), texto = blocos.find(b => b.tipo === 'texto')!, codigo = blocos.find(b => b.tipo === 'codigo')!;
  usarInterface.setState({ editando: texto.id });
  doAgente(escreverR(codigo.id, 'x <- 42'));
  await passar(2500);
  expect(usarInterface.getState().editando).toBe(texto.id);
  doAgente(q => ({ ...q, secoes: q.secoes.map(s => ({ ...s, blocos: s.blocos.map(b => b.id === texto.id && b.tipo === 'texto' ? { ...b, html: '<p>Outro</p>' } : b) })) }));
  await passar(2500);
  expect(usarInterface.getState().editando).toBeNull();
  desfazer(); desfazer();
  expect(todosOsBlocos(projeto()).find(b => b.id === codigo.id)).toEqual(codigo);
});
it('um elemento novo do agente aparece, e um excluído não volta durante o prazo do desfazer', async () => {
  const espera = carregarBiblioteca();
  await passar(50); await espera;
  const [primeiro] = usarBiblioteca.getState().elementos;
  excluirElemento(primeiro!.nome, false);
  await p.elemento.salvar({ ...primeiro!, nome: 'do-agente', rotulo: 'Do agente' }).catch(() => {});
  window.dispatchEvent(new Event('focus'));
  await passar(100);
  const nomes = usarBiblioteca.getState().elementos.map(e => e.nome);
  expect(nomes).toContain('do-agente');
  expect(nomes).not.toContain(primeiro!.nome);
});
