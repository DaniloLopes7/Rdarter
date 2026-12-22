import type { PonteRDarter, Resposta } from '../nucleo/contrato';

declare global { interface Window { rdarter?: PonteRDarter } }

let atual: PonteRDarter | null = null;

/** A ponte do Electron. No desenvolvimento e nos testes, principal.tsx troca pela de memória com `usarPonte`. */
export function ponte(): PonteRDarter {
  const p = atual ?? window.rdarter;
  if (!p) throw new Error('A ponte com o app não foi carregada.');
  return p;
}
export function usarPonte(p: PonteRDarter | null) { atual = p; }

/** Um pedido que falha no caminho vira a mesma resposta de uma falha prevista: quem chama trata um caso só. */
export async function pedir<T>(pedido: Promise<Resposta<T>>): Promise<Resposta<T>> {
  try {
    return await pedido;
  } catch (e) {
    return { ok: false, mensagem: 'O app não conseguiu terminar a ação.', detalhes: e instanceof Error ? e.message : String(e) };
  }
}
