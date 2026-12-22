import { vi } from 'vitest';
import { criarPonteDeMemoria, type PonteDeMemoria } from '../../editor/dev/ponte-de-memoria';
import { usarPonte } from '../../editor/ponte';
import { porProjetoAberto, usarDocumento } from '../../editor/estado/documento';
import { usarInterface } from '../../editor/estado/interface';
import { porResultados } from '../../editor/estado/resultados';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Projeto } from '../../nucleo/tipos';

export const RELATORIO = '/exemplos/Relatório de vendas', PAINEL = '/exemplos/Painel do trimestre';

/** Ponte nova, interface limpa e o projeto pedido aberto com os resultados prontos. */
export async function preparar(pasta = RELATORIO): Promise<PonteDeMemoria> {
  const p = criarPonteDeMemoria({ demora: 10, etapaDoPdf: 10 });
  usarPonte(p);
  usarInterface.setState(usarInterface.getInitialState(), true);
  const r = await p.projeto.abrir(pasta);
  if (!r.ok || r.valor.situacao !== 'aberto') throw new Error('exemplo não abriu');
  porProjetoAberto(r.valor.aberto);
  porResultados(r.valor.aberto.resultados);
  usarInterface.setState({ tela: 'montar' });
  return p;
}
export const doc = () => usarDocumento.getState();
export const projeto = (): Projeto => { const p = doc().projeto; if (!p) throw new Error('nenhum projeto aberto'); return p; };
export const intitular = (titulo: string) => (p: Projeto): Projeto => ({ ...p, titulo });
export const escreverR = (id: string, r: string) => (p: Projeto): Projeto => trocarBloco(p, id, b => ({ ...b, r } as Bloco));
export const passar = (ms: number) => vi.advanceTimersByTimeAsync(ms);
