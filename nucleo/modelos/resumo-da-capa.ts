import type { Projeto } from '../tipos';
/** Número curto da primeira página. Mudou a página e a capa não foi refeita, ele acusa. */
export function resumoDaCapa(p: Projeto) {
  let n = 0xcbf29ce484222325n;
  for (const c of new TextEncoder().encode(JSON.stringify([p.pagina, p.secoes[0]]))) n = BigInt.asUintN(64, (n ^ BigInt(c)) * 0x100000001b3n);
  return n.toString(16).padStart(16, '0');
}
