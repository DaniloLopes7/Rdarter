/** Regra do desfazer, igual para o documento e para o rascunho do elemento. */
export const LIMITE_DE_PASSOS = 60;
const JUNCAO = 1000;

export interface Historico<T> { passado: readonly T[]; futuro: readonly T[] }
export const historicoVazio = { passado: [], futuro: [] } as const;

/** Mudanças seguidas com a mesma etiqueta, a menos de 1 segundo uma da outra, contam como um passo. */
export function criarJuncao() {
  let ultima = '', quando = 0;
  return {
    junta(etiqueta: string | undefined): boolean {
      const agora = Date.now(), sim = !!etiqueta && etiqueta === ultima && agora - quando < JUNCAO;
      ultima = etiqueta ?? ''; quando = agora;
      return sim;
    },
    encerrar() { ultima = ''; },
  };
}

export const comPasso = <T>(h: Historico<T>, anterior: T): Historico<T> => ({ passado: [...h.passado.slice(1 - LIMITE_DE_PASSOS), anterior], futuro: [] });

export function voltar<T>(h: Historico<T>, atual: T): { valor: T; historico: Historico<T> } | null {
  const valor = h.passado.at(-1);
  return valor === undefined ? null : { valor, historico: { passado: h.passado.slice(0, -1), futuro: [...h.futuro, atual] } };
}
export function avancar<T>(h: Historico<T>, atual: T): { valor: T; historico: Historico<T> } | null {
  const valor = h.futuro.at(-1);
  return valor === undefined ? null : { valor, historico: { passado: [...h.passado, atual], futuro: h.futuro.slice(0, -1) } };
}
