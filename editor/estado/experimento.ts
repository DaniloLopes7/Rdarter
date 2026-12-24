import { create } from 'zustand';
import { SEM_FUNCAO, lerFuncao } from '../../nucleo/item';
import type { BlocoItem, ResultadoDeBloco, ValorDeAjuste } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { usarRascunho, type Rascunho } from './rascunho';

/** Conjuntos de dados que todo R tem: servem para testar um item que pede uma variável. */
export const VARIAVEIS_DE_EXEMPLO = ['mtcars', 'iris'] as const;

export interface EstadoDoExperimento { resultado: ResultadoDeBloco | null; /** O código que deu este resultado. */ r?: string; rodando: boolean; /** Por que não rodou. */ mensagem: string }
const PARADO: EstadoDoExperimento = { resultado: null, r: undefined, rodando: false, mensagem: '' };
export const usarExperimento = create<EstadoDoExperimento>()(() => PARADO);

export function valoresDoRascunho({ r, valores }: Pick<Rascunho, 'r' | 'valores'>): Record<string, ValorDeAjuste> {
  const faltam = (lerFuncao(r)?.ajustes ?? []).filter(a => a.tipo === 'variavel' && !Object.hasOwn(valores, a.nome));
  return { ...valores, ...Object.fromEntries(faltam.map(a => [a.nome, VARIAVEIS_DE_EXEMPLO[0]])) };
}
export function itemDoRascunho(): BlocoItem {
  const { rascunho, meiaPagina } = usarRascunho.getState();
  return { tipo: 'item', id: 'item', modelo: '', rotulo: rascunho.rotulo, r: rascunho.r, valores: valoresDoRascunho(rascunho), ...(meiaPagina && { largura: 'meia' as const }) };
}

let numero = 0;
/** Roda a função fora do documento. O resultado anterior fica na tela até o novo chegar. */
export async function experimentar(): Promise<void> {
  const minha = ++numero, item = itemDoRascunho();
  if (!lerFuncao(item.r)) return usarExperimento.setState({ rodando: false, mensagem: SEM_FUNCAO });
  usarExperimento.setState({ rodando: true, mensagem: '' });
  const r = await pedir(ponte().r.experimentar(item));
  if (minha !== numero) return;
  usarExperimento.setState(r.ok ? { rodando: false, resultado: r.valor, r: item.r } : { rodando: false, mensagem: r.codigo === 'cancelado' ? '' : r.mensagem });
}
export function largarExperimento() { numero++; usarExperimento.setState(PARADO); }
