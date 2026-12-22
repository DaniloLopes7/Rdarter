/** Menor troca que leva `de` a `para`. Mantém o cursor no lugar quando o texto muda por fora do editor de código. */
export function trechoMudado(de: string, para: string): { from: number; to: number; insert: string } {
  const menor = Math.min(de.length, para.length);
  let inicio = 0, fim = 0;
  while (inicio < menor && de[inicio] === para[inicio]) inicio++;
  while (fim < menor - inicio && de[de.length - 1 - fim] === para[para.length - 1 - fim]) fim++;
  return { from: inicio, to: de.length - fim, insert: para.slice(inicio, para.length - fim) };
}
