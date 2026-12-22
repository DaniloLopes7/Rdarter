import type { Caixa } from '../../nucleo/livre';

type Eixo = 'x' | 'y';
/** Um vão entre dois blocos: vai de `de` a `ate` no eixo, desenhado na altura `em` do outro eixo. */
export interface Espaco { eixo: Eixo; em: number; de: number; ate: number }

const TAMANHO = { x: 'largura', y: 'altura' } as const, OUTRO = { x: 'y', y: 'x' } as const;

/**
 * Guia de espaço igual entre três blocos: o do meio com vãos iguais, ou o da ponta repetindo o vão dos outros dois.
 * `caixa` já está deslocada nos dois eixos. Devolve o ajuste no eixo e os dois vãos, ou `null` se nada fica a até `tolerancia`.
 */
export function espacoIgual(caixa: Caixa, eixo: Eixo, outras: readonly Caixa[], tolerancia: number): { ajuste: number; espacos: Espaco[] } | null {
  const lado = OUTRO[eixo], t = TAMANHO[eixo], tl = TAMANHO[lado];
  const fim = (c: Caixa) => c[eixo] + c[t], cruza = (a: Caixa, b: Caixa) => Math.min(a[lado] + a[tl], b[lado] + b[tl]) - Math.max(a[lado], b[lado]) > 0.05;
  const antesDe = (c: Caixa) => outras.filter(o => o !== c && cruza(o, c) && fim(o) <= c[eixo] + tolerancia).sort((a, b) => fim(b) - fim(a))[0];
  const depoisDe = (c: Caixa) => outras.filter(o => o !== c && cruza(o, c) && o[eixo] >= fim(c) - tolerancia).sort((a, b) => a[eixo] - b[eixo])[0];
  const a = antesDe(caixa), d = depoisDe(caixa), casos: { inicio: number; pares: [Caixa | null, Caixa | null][] }[] = [];
  if (a && d && d[eixo] - fim(a) > caixa[t]) casos.push({ inicio: (fim(a) + d[eixo] - caixa[t]) / 2, pares: [[a, null], [null, d]] });
  const aa = a && antesDe(a), dd = d && depoisDe(d);
  if (a && aa && a[eixo] - fim(aa) > 0.05) casos.push({ inicio: fim(a) + a[eixo] - fim(aa), pares: [[aa, a], [a, null]] });
  if (d && dd && dd[eixo] - fim(d) > 0.05) casos.push({ inicio: d[eixo] - (dd[eixo] - fim(d)) - caixa[t], pares: [[null, d], [d, dd]] });
  const melhor = casos.map(c => ({ ...c, ajuste: c.inicio - caixa[eixo] })).filter(c => Math.abs(c.ajuste) <= tolerancia).sort((p, q) => Math.abs(p.ajuste) - Math.abs(q.ajuste))[0];
  if (!melhor) return null;
  const pronta = { ...caixa, [eixo]: melhor.inicio };
  return {
    ajuste: melhor.ajuste,
    espacos: melhor.pares.map(([p, q]) => {
      const e = p ?? pronta, s = q ?? pronta;
      return { eixo, de: fim(e), ate: s[eixo], em: (Math.max(e[lado], s[lado]) + Math.min(e[lado] + e[tl], s[lado] + s[tl])) / 2 };
    }),
  };
}
