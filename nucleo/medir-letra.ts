import type { Estilo } from './tipos';
import { LARGURAS } from './larguras';

/** Um ponto da tela, em milímetros. */
export const MM_POR_PX = 25.4 / 96;
export type Letra = Pick<Estilo, 'fonte' | 'tamanho' | 'peso' | 'negrito' | 'espacamento' | 'entrelinha'>;
const PADRAO = 'Times New Roman';

/** Largura de um texto de uma linha, em milímetros. É uma conta, e não uma medida da tela: serve para escolher antes de desenhar. */
export function larguraDoTexto(t: string, { fonte = PADRAO, tamanho = 16, peso, negrito, espacamento = 0 }: Letra): number {
  const [letras, forte, pesoForte] = LARGURAS[fonte] ?? LARGURAS.Inter!, p = peso ?? (negrito ? 700 : 400);
  let centesimos = 0, quantas = 0;
  for (const c of t.replaceAll('\u00a0', ' ').normalize('NFD').replace(/\p{M}/gu, '')) {
    const i = c.charCodeAt(0) - 32;
    // Fora da tabela ficam sinais como — e −. A letra n é um tamanho médio.
    centesimos += Number(letras.slice(i >= 0 && i < 95 ? i * 2 : 156, (i >= 0 && i < 95 ? i * 2 : 156) + 2));
    quantas++;
  }
  const engorda = 1 + (forte - 1) * Math.min(1, Math.max(0, (p - 400) / Math.max(1, pesoForte - 400)));
  return (centesimos / 100 * engorda + quantas * espacamento) * tamanho * MM_POR_PX;
}
/** As linhas em que um texto se divide em uma largura, em milímetros. */
export function quebrar(t: string, largura: number, letra: Letra): string[] {
  return t.split('\n').flatMap((paragrafo) => {
    const linhas: string[] = [];
    let linha = '';
    for (const palavra of paragrafo.split(' ')) {
      const junto = linha ? linha + ' ' + palavra : palavra;
      if (linha && larguraDoTexto(junto, letra) > largura) { linhas.push(linha); linha = palavra; }
      else linha = junto;
    }
    return [...linhas, linha];
  });
}
const AMOSTRA = 'o projeto mostra como a cidade organiza as entregas em cada bairro ';
/** Quantas letras de um texto comum cabem em uma linha. */
export const letrasPorLinha = (largura: number, letra: Letra) => Math.max(1, Math.floor(largura / (larguraDoTexto(AMOSTRA, letra) / AMOSTRA.length)));
