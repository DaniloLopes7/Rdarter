import type { BlocoFolhas, DesenhoDePontos } from './tipos';

export const COR_DAS_FOLHAS = '#141414';
export const medidaDaMatriz = (d: DesenhoDePontos) => ({ colunas: Math.ceil(d.largura), linhas: Math.ceil(d.altura) });
/** Oito casas por byte, linha a linha. */
export function empacotar(casas: ArrayLike<number | boolean>): string {
  const bytes = new Uint8Array(Math.ceil(casas.length / 8));
  for (let i = 0; i < casas.length; i++) if (casas[i]) bytes[i >> 3]! |= 128 >> (i & 7);
  let texto = '';
  for (const b of bytes) texto += String.fromCharCode(b);
  return btoa(texto);
}
export function desempacotar(pontos: string, total: number): Uint8Array {
  const texto = atob(pontos), casas = new Uint8Array(total);
  for (let i = 0; i < total; i++) casas[i] = (texto.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return casas;
}
/** Um traço por sequência de pontos. O tracejado separa um ponto do outro e recomeça em cada traço. */
function tracos({ pontos, ...medida }: DesenhoDePontos, lado: number) {
  const { colunas, linhas } = medidaDaMatriz({ pontos, ...medida }), casas = desempacotar(pontos, colunas * linhas);
  let d = '';
  for (let y = 0; y < linhas; y++)
    for (let x = 0; x < colunas; x++) {
      if (!casas[y * colunas + x]) continue;
      const de = x;
      while (x + 1 < colunas && casas[y * colunas + x + 1]) x++;
      d += `M${de} ${+(y + lado / 2).toFixed(3)}h${+(x - de + lado).toFixed(3)}`;
    }
  return d;
}
/** Desenho em vetor: nítido no papel em qualquer tamanho. A base das plantas fica presa ao pé do bloco. */
export function folhasEmSvg(b: BlocoFolhas): string {
  if (!b.desenho) return '';
  const { largura, altura } = b.desenho, lado = b.composicao === 'capa' ? 6 / 7 : 0.8, cor = (b.estilo?.cor ?? COR_DAS_FOLHAS).replace(/[<>"&]/g, '');
  const d = tracos(b.desenho, lado), traco = `fill="none" stroke="${cor}" stroke-width="${+lado.toFixed(4)}"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" preserveAspectRatio="xMidYMax slice">` +
    `<filter id="h" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="${+(largura / 100).toFixed(2)}"/></filter>` +
    `<path d="${d}" ${traco} opacity=".13" filter="url(#h)"/>` +
    `<path d="${d}" ${traco} stroke-dasharray="${+lado.toFixed(4)} ${+(1 - lado).toFixed(4)}"/></svg>`
  );
}
const guardados = new WeakMap<DesenhoDePontos, { chave: string; endereco: string }>();
/** Para `<img src>`. Guarda o último: a tela redesenha o bloco a cada movimento do mouse. */
export function enderecoDasFolhas(b: BlocoFolhas): string {
  if (!b.desenho) return '';
  const chave = b.composicao + (b.estilo?.cor ?? ''), pronto = guardados.get(b.desenho);
  if (pronto?.chave === chave) return pronto.endereco;
  const endereco = 'data:image/svg+xml,' + encodeURIComponent(folhasEmSvg(b));
  guardados.set(b.desenho, { chave, endereco });
  return endereco;
}
