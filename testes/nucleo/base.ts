import type { Projeto, Bloco } from '../../nucleo/tipos';
export const pagina: Projeto['pagina'] = {
  tamanho: 'A4',
  orientacao: 'retrato',
  margemLateral: 18,
  margemVertical: 20,
  rodape: { numero: true, titulo: true, data: false },
};
export const caixa = (x = 18, y = 113) => ({ x, y, largura: 30, altura: 25, alturaAutomatica: false });
export const projeto = (...blocos: Bloco[]): Projeto => ({
  titulo: 'A\t"ç😀',
  versao: 2,
  formato: 'rdarter/projeto',
  pagina,
  secoes: [{ modo: 'livre', id: 's1', blocos }],
});
export const codigo = (id: string, x = 18, y = 113): Bloco => ({
  tipo: 'codigo',
  id,
  r: '1 + 1',
  moldura: caixa(x, y),
});
/** Congela por dentro: uma função do núcleo que altere o que recebeu lança erro no teste. */
export function congelar<T>(x: T): T {
  if (typeof x === 'object' && x !== null && !Object.isFrozen(x)) {
    Object.freeze(x);
    Object.values(x).forEach(congelar);
  }
  return x;
}
/** Sorteio que se repete: o mesmo número dá a mesma sequência. */
export function sorteio(semente: number) {
  return () => {
    semente = (semente * 48271) % 2147483647;
    return semente / 2147483647;
  };
}
