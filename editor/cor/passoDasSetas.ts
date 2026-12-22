import type { KeyboardEvent } from 'react';

const SETAS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
/** Uma unidade por seta, ou 10 com Shift. Chama `mover` só quando a tecla é uma seta. */
export const passoDasSetas = (mover: (x: number, y: number) => void) => (e: KeyboardEvent) => {
  const d = SETAS[e.key];
  if (!d) return;
  e.preventDefault();
  const quanto = e.shiftKey ? 10 : 1;
  mover(d[0] * quanto, d[1] * quanto);
};
