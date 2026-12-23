import type { BlocoCodigo, BlocoItem, MensagemDoR, ResultadoDeBloco } from '../../nucleo/tipos';

export type TempoLimite = 10 | 30 | 60;
export const LIMITES: readonly { valor: TempoLimite; rotulo: string }[] = [{ valor: 10, rotulo: '10 segundos' }, { valor: 30, rotulo: '30 segundos' }, { valor: 60, rotulo: '1 minuto' }];
export const rotuloDoLimite = (s: number) => LIMITES.find(l => l.valor === s)?.rotulo ?? `${s} segundos`;
/** O próximo limite, ou `null` no maior. */
export const limiteSeguinte = (s: number): TempoLimite | null => LIMITES.find(l => l.valor > s)?.valor ?? null;

export const comLinha = ({ mensagem, linha }: MensagemDoR) => linha > 0 ? `${mensagem} (linha ${linha})` : mensagem;

/** Nome do pacote que falta, na mensagem do R em português ou em inglês. */
export function pacoteQueFalta(mensagem: string): string | null {
  return /(?:n[ãa]o h[áa] nenhum pacote chamado|there is no package called)\s*['"‘’“”`]*([A-Za-z][\w.]*\w)/i.exec(mensagem)?.[1] ?? null;
}

interface Situacao {
  alterado: boolean; testando: boolean;
  /** O R vai rodar sem a pessoa pedir. */
  automatico: boolean;
  /** O resultado na tela é de antes de uma mudança em outro bloco. */
  antigo: boolean;
  /** Nunca rodou, em um projeto que pode rodar. */
  semTeste: boolean;
  ativo: boolean;
}
const naoRoda = (b: BlocoCodigo | BlocoItem) => b.tipo === 'codigo' && b.executar === false;
/** Linha cinza no pé do bloco de código (seções 4.6, 5.4 e 9.1). */
export function notaDoCodigo(b: BlocoCodigo | BlocoItem, { alterado, testando, automatico, antigo, semTeste, ativo }: Situacao): string {
  if (naoRoda(b)) return 'Este bloco não é executado';
  if (alterado) return testando ? 'Testando…' : automatico ? 'Será testado quando você parar de digitar' : 'Alterado. Clique em Testar';
  if (!automatico && (antigo || semTeste)) return testando ? 'Testando…' : antigo ? 'Resultado antigo. Clique em Testar' : 'Ainda não testado. Clique em Testar';
  return ativo && b.tipo === 'codigo' && b.mostrarCodigo === false ? 'O código não aparece no PDF' : '';
}

/** O que vale mostrar: nada do código anterior, nem de um bloco que não roda. */
export const resultadoVisivel = (b: BlocoCodigo | BlocoItem, r: ResultadoDeBloco | undefined, alterado: boolean) => alterado || naoRoda(b) ? undefined : r;
