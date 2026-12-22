interface Ponto { x: number; y: number }
/** Onde a pessoa clicou no conteúdo parado. O editor que toma o lugar dele põe o cursor ali. */
let entrada: { id: string; de: Ponto; ate: Ponto } | null = null;

function pontoDe(no: Node, posicao: number): Ponto | null {
  const r = document.createRange();
  r.setStart(no, posicao);
  const c = r.getClientRects()[0];
  return c ? { x: c.left, y: c.top + c.height / 2 } : null;
}

/** Guarda o clique, ou o trecho que a pessoa acabou de marcar arrastando ou com dois cliques. */
export function guardarEntrada(id: string, e: { clientX: number; clientY: number; currentTarget: Element }) {
  const caixa = e.currentTarget, r = caixa.getBoundingClientRect(), s = getSelection();
  let de: Ponto = { x: e.clientX, y: e.clientY }, ate = de;
  if (s && !s.isCollapsed && s.anchorNode && s.focusNode && caixa.contains(s.anchorNode) && caixa.contains(s.focusNode)) {
    const a = pontoDe(s.anchorNode, s.anchorOffset), b = pontoDe(s.focusNode, s.focusOffset);
    if (a && b) { de = a; ate = b; }
  }
  // Relativo à caixa: a página pode andar entre o clique e a chegada do editor.
  const dentro = (p: Ponto): Ponto => ({ x: p.x - r.left, y: p.y - r.top });
  entrada = { id, de: dentro(de), ate: dentro(ate) };
}
/** Devolve o clique em coordenadas da janela e o esquece. */
export function tomarEntrada(id: string, caixa: Element): { de: Ponto; ate: Ponto } | null {
  const e = entrada;
  if (e?.id !== id) return null;
  entrada = null;
  // Um clique no recuo do bloco vale para a letra mais próxima.
  const r = caixa.getBoundingClientRect(), entre = (n: number, max: number) => Math.min(Math.max(n, 1), Math.max(1, max - 1));
  const fora = (p: Ponto): Ponto => ({ x: entre(p.x, r.width) + r.left, y: entre(p.y, r.height) + r.top });
  return { de: fora(e.de), ate: fora(e.ate) };
}
