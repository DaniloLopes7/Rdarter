import type { CSSProperties } from 'react';
import type { Caixa } from '../../nucleo/livre';
import type { Bloco } from '../../nucleo/tipos';

export type Papel = { largura: number; altura: number };
const parte = (n: number, total: number) => `${+(n / total * 100).toFixed(3)}%`;
/** Porcentagens da folha: a camada de seleção acompanha o zoom sem nenhuma conta nova. */
export const lugar = (c: Caixa, f: Papel): CSSProperties => ({ left: parte(c.x, f.largura), top: parte(c.y, f.altura), width: parte(c.largura, f.largura), height: parte(c.altura, f.altura) });

/** A caixa com a altura medida na tela, quando a altura é automática. */
export function caixaDe(b: Bloco, alturas: Readonly<Record<string, number>>): Caixa {
  const { x, y, largura, altura, alturaAutomatica } = b.moldura!;
  return { x, y, largura, altura: alturaAutomatica ? alturas[b.id] ?? altura : altura };
}
