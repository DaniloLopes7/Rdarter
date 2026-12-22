/** Número digitado, preso entre os limites, ou `null` se o texto ainda não é um número. */
export const lerNumero = (texto: string, minimo: number, maximo: number): number | null =>
  /^-?\d+([.,]\d+)?$/.test(texto) ? Math.min(maximo, Math.max(minimo, parseFloat(texto.replace(',', '.')))) : null;
