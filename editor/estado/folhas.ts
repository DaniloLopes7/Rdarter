import { create } from 'zustand';
import { acharBloco } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { BlocoFolhas, DesenhoDePontos } from '../../nucleo/tipos';
import type { PedidoDeFolhas } from '../blocos/desenhar-folhas';
import { mudarDocumento, usarDocumento } from './documento';
import { avisar } from './interface';

type Mudanca = Partial<Pick<BlocoFolhas, 'composicao' | 'semente' | 'topo'>>;
/** Escolhas que esperam o desenho. O painel já as mostra, e o documento só muda com o desenho pronto. */
export const usarFolhas = create<{ pendente: { id: string; mudanca: Mudanca } | null }>()(() => ({ pendente: null }));
export const sortearSemente = () => 1 + Math.floor(Math.random() * 99999);

type Desenhista = (p: PedidoDeFolhas) => Promise<DesenhoDePontos>;
let auxiliar: Worker | undefined, numero = 0;
const espera = new Map<number, { pronto: (d: DesenhoDePontos) => void; falhou: (e: Error) => void }>();
/** Outro processo: o desenho leva cerca de um segundo, e a janela pararia. */
const noAuxiliar: Desenhista = pedido => new Promise((pronto, falhou) => {
  if (!auxiliar) {
    auxiliar = new Worker(new URL('../blocos/folhas.worker.ts', import.meta.url), { type: 'module' });
    auxiliar.onmessage = ({ data }: MessageEvent<{ numero: number; desenho?: DesenhoDePontos; erro?: string }>) => {
      const quem = espera.get(data.numero);
      espera.delete(data.numero);
      if (data.desenho) quem?.pronto(data.desenho); else quem?.falhou(Error(data.erro));
    };
    auxiliar.onerror = e => { for (const q of espera.values()) q.falhou(Error(e.message)); espera.clear(); auxiliar = undefined; };
  }
  espera.set(++numero, { pronto, falhou });
  auxiliar.postMessage({ numero, pedido });
});
let desenhista = noAuxiliar;
/** Só para testes: o canvas não existe no Node. */
export const definirDesenhista = (d: Desenhista | null) => { desenhista = d ?? noAuxiliar; };

const FOLHA_A4 = { largura: 210, altura: 297 };
export const desenhar = (b: Pick<BlocoFolhas, 'composicao' | 'semente' | 'topo' | 'moldura'>) => {
  const { largura, altura } = b.moldura ?? FOLHA_A4;
  // Muito além disto o desenho fica fora do papel, e só gastaria memória.
  return desenhista({ composicao: b.composicao, semente: b.semente, topo: b.topo, proporcao: Math.min(6, Math.max(0.1, altura / largura)) });
};
export const avisarFalhaDasFolhas = () => avisar('Não consegui desenhar as folhas', 'Fechar');

/** Muda a semente, a altura ou a composição e redesenha, em um passo só do desfazer. */
export async function mudarFolhas(id: string, mudanca: Mudanca, campo?: string) {
  const projeto = usarDocumento.getState().projeto, b = projeto && acharBloco(projeto, id)?.bloco, antes = usarFolhas.getState().pendente;
  if (b?.tipo !== 'folhas') return;
  const tudo = { ...(antes?.id === id && antes.mudanca), ...mudanca }, meu = { id, mudanca: tudo }, { sessao } = usarDocumento.getState();
  const vale = () => usarFolhas.getState().pendente === meu;
  usarFolhas.setState({ pendente: meu });
  // Um controle deslizante muda dezenas de vezes por segundo: só o último valor é desenhado.
  if (campo) await new Promise(f => setTimeout(f, 180));
  if (!vale()) return;
  const desenho = await desenhar({ ...b, ...tudo }).catch(() => null);
  if (!vale()) return;
  usarFolhas.setState({ pendente: null });
  if (!desenho) return avisarFalhaDasFolhas();
  if (usarDocumento.getState().sessao === sessao) mudarDocumento(p => trocarBloco(p, id, x => x.tipo === 'folhas' ? { ...x, ...tudo, desenho } : x), campo && `${id}:${campo}`);
}
