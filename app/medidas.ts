import type { BlocoMedido } from '../nucleo/revisao';

const PX_POR_MM = 96 / 25.4, FOLGA = 2;
function* textosDe(raiz: ParentNode & Node): Generator<Text> {
  const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = andar.nextNode(); n; n = andar.nextNode()) if (n.nodeValue!.trim() && !/^(?:STYLE|SCRIPT|TEMPLATE)$/i.test(n.parentElement?.nodeName ?? '')) yield n as Text;
  for (const e of raiz.querySelectorAll('*')) if (e.shadowRoot) yield* textosDe(e.shadowRoot);
}
/** O pai que aparece na tela: quem está na vaga do elemento fica dentro da caixa dele. */
const paiDe = (e: Element): Element | null => e.assignedSlot ?? e.parentElement ?? ((r) => (r instanceof ShadowRoot ? r.host : null))(e.getRootNode());

const lapis = document.createElement('canvas').getContext('2d')!;
/** O contorno das letras. A caixa da linha não serve: com entrelinha apertada, a letra passa dela. */
function letrasDe(t: Text) {
  const faixa = document.createRange();
  faixa.selectNodeContents(t);
  const linhas = [...faixa.getClientRects()].filter(r => r.width && r.height), primeira = linhas[0], fim = linhas.at(-1);
  if (!primeira || !fim) return null;
  const { fontStyle, fontWeight, fontSize, fontFamily, writingMode } = getComputedStyle(t.parentElement!);
  lapis.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  const m = lapis.measureText(t.nodeValue!.trim()), escala = writingMode.startsWith('h') ? primeira.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) : 0;
  // O espaço do fim de uma linha passa da borda sem aparecer.
  const espaco = lapis.measureText(' ').width * escala;
  return {
    /** Em um título apertado, a cedilha e a perna do g passam da última linha, e isso é normal. */
    perna: Math.max(FOLGA, parseFloat(fontSize) * 0.3),
    esquerda: Math.min(...linhas.map(r => r.left)) + espaco, direita: Math.max(...linhas.map(r => r.right)) - espaco,
    topo: primeira.top + (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) * escala, base: fim.bottom - (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) * escala,
  };
}

/** Mede cada bloco da página que vai ser impressa. `util`: largura entre as margens, em milímetros. */
export function medir(util: number): Record<string, BlocoMedido> {
  // Fora da impressão, a página em fluxo teria a largura da janela.
  const largura = document.createElement('style');
  largura.textContent = `.pagina.fluxo { width: ${util}mm; }`;
  document.head.append(largura);
  try {
    const medidas: Record<string, BlocoMedido> = {};
    for (const bloco of document.querySelectorAll<HTMLElement>('.bloco[id]')) {
      const caixa = bloco.getBoundingClientRect(), m: BlocoMedido = medidas[bloco.id] = { altura: caixa.height / PX_POR_MM };
      for (const t of textosDe(bloco)) {
        const l = letrasDe(t);
        if (!l) continue;
        // A moldura da página livre também corta, e por isso entra na conta.
        const ultima = bloco.closest('.moldura') ?? bloco, trecho = t.nodeValue!.trim().slice(0, 60);
        for (let e = t.parentElement as Element | null; e && !m.escondido; e = e === ultima ? null : paiDe(e)) {
          const { overflowX, overflowY, overflowClipMargin } = getComputedStyle(e);
          if ((overflowX === 'visible' && overflowY === 'visible') || (overflowClipMargin && overflowClipMargin !== '0px')) continue;
          const c = e.getBoundingClientRect();
          if ((overflowX !== 'visible' && (l.direita > c.right + FOLGA || l.esquerda < c.left - FOLGA)) || (overflowY !== 'visible' && (l.base > c.bottom + FOLGA || l.topo < c.top - FOLGA))) m.escondido = trecho;
        }
        if (!m.passa && (l.direita > caixa.right + FOLGA || l.base > caixa.bottom + l.perna)) m.passa = trecho;
      }
    }
    return medidas;
  } finally { largura.remove(); }
}
