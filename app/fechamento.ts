/** O que o fechamento precisa da janela. Separado do Electron para poder ser testado. */
export interface JanelaAFechar {
  pedir(): void;
  /** A página responde a um pedido simples? */
  responde(): Promise<boolean>;
  /** A pessoa escolhe entre esperar e fechar mesmo assim. */
  perguntar(): Promise<boolean>;
  destruir(): void;
}

/**
 * A página grava tudo antes de fechar e pode estar perguntando algo à pessoa: enquanto ela responde, não há prazo.
 * Só quando a página para de responder o processo principal oferece a escolha.
 */
export function criarFechamento(j: JanelaAFechar, espera = 5000) {
  let ligada = false, terminou = false, relogio: ReturnType<typeof setTimeout> | undefined, perguntando = false;
  function encerrar() {
    if (terminou) return;
    terminou = true;
    clearTimeout(relogio);
    j.destruir();
  }
  async function conferir(pedido: typeof relogio) {
    if (terminou || perguntando || await j.responde() || terminou || pedido !== relogio) return;
    perguntando = true;
    const fechar = await j.perguntar().finally(() => { perguntando = false; });
    if (fechar) encerrar(); else if (!terminou) vigiar();
  }
  function vigiar() {
    clearTimeout(relogio);
    relogio = setTimeout(() => void conferir(relogio), espera);
  }
  return {
    /** A página já ouve o pedido de fechar. Antes disso não há nada para gravar. */
    ligar() { ligada = true; },
    /** A página recarregou ou caiu. */
    desligar() { ligada = false; },
    /** Devolve se a janela pode fechar já. */
    aoFechar(): boolean {
      if (terminou || !ligada) { terminou = true; clearTimeout(relogio); return true; }
      // Pede de novo a cada clique: a pessoa pode ter escolhido "Continuar editando" na vez anterior.
      j.pedir();
      vigiar();
      return false;
    },
    pronto: encerrar,
  };
}
