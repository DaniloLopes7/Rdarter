import { create } from 'zustand';
import type { Ambiente, EventoDeInstalacao } from '../../nucleo/contrato';
import { pedir, ponte } from '../ponte';
import { carregarConfiguracoes } from './configuracoes';

export type PassoDaInstalacao = 'r' | 'pacotes' | 'sessao';
export interface FalhaDaInstalacao { passo: PassoDaInstalacao; mensagem: string; comando?: string; detalhes?: string }
export interface EstadoDoAmbiente {
  /** `null` até a primeira verificação terminar. */
  ambiente: Ambiente | null;
  verificando: boolean;
  /** Continua valendo se a pessoa sair da tela no meio da instalação. */
  instalando: { passo: PassoDaInstalacao; texto: string; fracao: number | null } | null;
  falha: FalhaDaInstalacao | null;
}
export const usarAmbiente = create<EstadoDoAmbiente>()(() => ({ ambiente: null, verificando: false, instalando: null, falha: null }));
const { getState: ler, setState: por } = usarAmbiente;

let emCurso: Promise<Ambiente | null> | null = null;
/** Procura o R, os pacotes e o Pandoc. Abre um processo do R, por isso só roda ao abrir o app, depois de instalar ou quando a pessoa pede. */
export function verificarAmbiente(): Promise<Ambiente | null> {
  return emCurso ??= (async () => {
    por({ verificando: true });
    try {
      const ambiente = await ponte().ambiente.verificar();
      por({ ambiente });
      return ambiente;
    } catch { return null; } finally { emCurso = null; por({ verificando: false }); }
  })();
}

export async function instalar(passo: 'r' | 'pacotes') {
  if (ler().instalando) return;
  por({ instalando: { passo, texto: passo === 'r' ? 'Preparando a instalação…' : 'Instalando…', fracao: null }, falha: null });
  const r = await pedir(ponte().ambiente.instalar(passo));
  if (!r.ok) por({ instalando: null, falha: r.codigo === 'cancelado' ? null : { passo, mensagem: r.mensagem, detalhes: r.detalhes } });
}
export function receberInstalacao(e: EventoDeInstalacao) {
  if (e.tipo === 'andamento') return por({ instalando: { passo: e.passo, texto: e.texto, fracao: e.fracao }, falha: null });
  if (!e.ok) {
    por({ instalando: null, falha: { passo: e.passo, mensagem: e.mensagem ?? 'A instalação parou antes do fim.', comando: e.comando, detalhes: e.detalhes } });
    return void verificarAmbiente();
  }
  // A barra fica até a verificação dizer qual é o próximo passo.
  void verificarAmbiente().then(() => { if (ler().instalando?.passo === e.passo) por({ instalando: null }); });
}

/** A pessoa mostra onde está o `Rscript`. Devolve o ambiente novo, ou `null` se desistiu ou se o arquivo não serve. */
export async function escolherR(): Promise<Ambiente | null> {
  const r = await pedir(ponte().ambiente.escolherR());
  if (!r.ok) { if (r.codigo !== 'cancelado') por({ falha: { passo: 'r', mensagem: r.mensagem, detalhes: r.detalhes } }); return null; }
  if (r.valor) {
    por({ ambiente: r.valor, falha: null });
    // O processo principal gravou o caminho novo. Com a cópia antiga, ele recusaria a próxima mudança.
    await carregarConfiguracoes();
  }
  return r.valor;
}

/** O que ainda falta para o app rodar R e gerar PDF. */
export type Pendencia = PassoDaInstalacao | 'pandoc' | null;
export function pendenciaDe(a: Ambiente | null): Pendencia {
  if (!a?.r) return 'r';
  if (a.pacotes.some(p => !p.versao)) return 'pacotes';
  if (!a.sessaoOk) return 'sessao';
  return a.pandoc ? null : 'pandoc';
}
