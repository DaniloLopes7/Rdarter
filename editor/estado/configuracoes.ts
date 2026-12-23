import { create } from 'zustand';
import type { Configuracoes } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { avisar } from './interface';

/** Valem até a leitura do disco terminar. */
const PADRAO: Configuracoes = {
  versao: 2, r: { caminho: null, idioma: 'pt_BR' },
  execucao: { testarEnquantoEscrevo: true, esperaSegundos: 1.5, tempoLimitePadrao: 10 },
  seguranca: { avisarProjetoDesconhecido: true, pastasConfiaveis: [] },
  pastas: { projetos: '', elementos: '' }, recentes: [],
};

export const usarConfiguracoes = create<Configuracoes>()(() => PADRAO);

export async function carregarConfiguracoes() {
  usarConfiguracoes.setState(await ponte().configuracoes.ler(), true);
}
/** Aplica na hora e grava. Se a gravação falhar, volta ao que era. */
export async function mudarConfiguracoes(f: (c: Configuracoes) => Configuracoes) {
  const antes = usarConfiguracoes.getState(), depois = f(antes);
  usarConfiguracoes.setState(depois, true);
  const r = await pedir(ponte().configuracoes.salvar(depois));
  // Os recentes daqui são os mais novos: o editor acompanha a abertura sem esperar o disco.
  if (r.ok) { if (usarConfiguracoes.getState() === depois) usarConfiguracoes.setState({ ...r.valor, recentes: depois.recentes }, true); return; }
  if (usarConfiguracoes.getState() === depois) usarConfiguracoes.setState(antes, true);
  avisar(r.mensagem, 'Fechar');
}
