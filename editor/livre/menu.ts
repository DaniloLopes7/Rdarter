import { abrirMenu } from '../estado/interface';

const LARGURA = 264, ALTURA = 430;
/** Abre o menu no ponto do clique, sem passar da folha. Com o id da página no lugar do bloco, abre o da página. */
export function abrirMenuNaFolha(e: { currentTarget: Element; clientX: number; clientY: number }, id: string) {
  const folha = e.currentTarget.closest('[data-folha]')?.getBoundingClientRect(), alvo = e.currentTarget.getBoundingClientRect();
  if (!folha) return;
  // A tecla de menu e o Enter não trazem o ponto do mouse.
  const [x, y] = e.clientX || e.clientY ? [e.clientX, e.clientY] : [alvo.left, alvo.bottom];
  const prender = (n: number, maximo: number) => Math.max(4, Math.min(n, maximo));
  abrirMenu({ tipo: 'bloco', id, x: prender(x - folha.left, folha.width - LARGURA), y: prender(y - folha.top + 8, folha.height - ALTURA) });
}
