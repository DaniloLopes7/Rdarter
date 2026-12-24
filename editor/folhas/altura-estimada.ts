import { ESTILO_PADRAO } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';

/** Respiro da folha em fluxo e vão entre as linhas, em px, como em pagina.css. */
const RESPIRO = 116, VAO = 16, MENOR_FOLHA = 800;
const LETRAS_POR_LINHA = 85, LINHA_DE_CODIGO = 22;
const vezes = (texto: string, trecho: RegExp) => texto.match(trecho)?.length ?? 0;

function alturaDoBloco(b: Bloco): number {
  if (b.tipo === 'texto') {
    const { tamanho = ESTILO_PADRAO.tamanho, entrelinha = ESTILO_PADRAO.entrelinha, recuo = 0 } = b.estilo ?? {};
    const letras = b.html.replace(/<[^>]*>/g, '').length * tamanho / ESTILO_PADRAO.tamanho;
    return Math.max(vezes(b.html, /<(?:p|li|br)\b/g), Math.ceil(letras / LETRAS_POR_LINHA), 1) * tamanho * entrelinha + 2 * recuo;
  }
  if (b.tipo === 'codigo') return (vezes(b.r, /\n/g) + 1) * LINHA_DE_CODIGO + 60;
  if (b.tipo === 'tabela') return b.linhas.length * 38;
  return b.tipo === 'imagem' ? 320 : 180;
}

/** Quanto as linhas de blocos devem ocupar na tela, em px. Só guarda o lugar do que ainda não foi montado: ao montar, vale a altura de verdade. */
export const alturaDasLinhas = (linhas: readonly (readonly Bloco[])[]): number =>
  linhas.reduce((soma, linha) => soma + Math.max(...linha.map(alturaDoBloco)) + VAO, 0);
export const alturaDaFolha = (linhas: readonly (readonly Bloco[])[]): number => Math.max(MENOR_FOLHA, RESPIRO + alturaDasLinhas(linhas));
