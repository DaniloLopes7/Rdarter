import type { Page } from '@playwright/test';

/** Defeitos de medida da janela: rolagem lateral, controle fora do alcance, controle coberto e texto cortado sem explicação. */
export function defeitosDeMedida(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const achados = new Set<string>(), L = innerWidth, A = innerHeight, FOLGA = 1.5;
    const raiz = document.scrollingElement!;
    if (raiz.scrollWidth > L) achados.add(`a janela rola para o lado (${raiz.scrollWidth} > ${L})`);
    const modais = [...document.querySelectorAll<HTMLElement>('[aria-modal=true]')].filter(m => m.getClientRects().length), // Com um menu ou o seletor aberto, só o que está por cima recebe o clique.
    camada = document.querySelector('.rd-fundo-de-menu')?.nextElementSibling ?? document.querySelector('.rd-menu'), dentro: Element = modais.at(-1) ?? camada ?? document.body;
    const nome = (e: Element) => `${e.tagName.toLowerCase()} “${(e.getAttribute('aria-label') ?? e.getAttribute('title') ?? e.textContent ?? '').trim().slice(0, 40)}” [${typeof e.className === 'string' ? e.className : ''}]`;
    const visivel = (e: Element) => { const c = e.getBoundingClientRect(), s = getComputedStyle(e); return c.width > 0 && c.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
    // O documento da pessoa tem a própria escala e o próprio corte, blocos livres podem se cobrir, e miniaturas são desenho.
    const doApp = (e: Element) => !e.closest('[aria-hidden=true], .rd-papel [id^=conteudo-], .rd-moldura, .rd-escudo');
    const textos: { e: Element; t: DOMRect }[] = [];
    /** A parte do elemento que aparece, depois do corte dos pais. `rola` diz se dá para trazer o resto. */
    const recorte = (e: Element) => {
      const c = e.getBoundingClientRect(); let { left, top, right, bottom } = c, rolaX = false, rolaY = false;
      const preso = getComputedStyle(e).position === 'fixed';
      for (let p = e.parentElement; p && !preso; p = p.parentElement) {
        const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') { if (s.position === 'fixed') break; continue; }
        const q = p.getBoundingClientRect();
        if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth) rolaX = true;
        if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight) rolaY = true;
        left = Math.max(left, q.left); right = Math.min(right, q.right); top = Math.max(top, q.top); bottom = Math.min(bottom, q.bottom);
        if (s.position === 'fixed') break;
      }
      return { c, left: Math.max(left, 0), top: Math.max(top, 0), right: Math.min(right, L), bottom: Math.min(bottom, A), rolaX, rolaY };
    };
    for (const e of dentro.querySelectorAll('button, input:not([type=file]), select, textarea, a[href], summary, [role=slider], [role=switch]')) {
      if (!visivel(e) || !doApp(e)) continue;
      const r = recorte(e);
      if (!r.rolaX && (r.left > r.c.left + FOLGA || r.right < r.c.right - FOLGA)) achados.add(`fora do alcance na horizontal: ${nome(e)}`);
      if (!r.rolaY && (r.top > r.c.top + FOLGA || r.bottom < r.c.bottom - FOLGA)) achados.add(`fora do alcance na vertical: ${nome(e)}`);
      if (r.right - r.left < 2 || r.bottom - r.top < 2 || getComputedStyle(e).pointerEvents === 'none' || e.matches(':disabled')) continue;
      const por = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      if (por && !e.contains(por) && !por.contains(e) && !e.closest('label')?.contains(por)) achados.add(`coberto: ${nome(e)} por ${nome(por)}`);
    }
    for (const e of dentro.querySelectorAll('*')) {
      if (!(e instanceof HTMLElement) || !doApp(e) || !visivel(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) continue;
      const s = getComputedStyle(e);
      // Reticências são aceitas quando o texto inteiro aparece ao passar o mouse, ou na folha, como na Estrutura.
      const explica = e.closest('[title], .rd-estrutura') !== null;
      if (s.overflowX !== 'visible' && !/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && !explica) achados.add(`texto cortado sem dica: ${nome(e)}`);
      const faixa = document.createRange(); faixa.selectNodeContents(e);
      const t = faixa.getBoundingClientRect(), r = recorte(e);
      if (s.overflowX === 'visible' && t.width && !explica && !r.rolaX) {
        const cartao = e.closest('button, li, article, section, [role=dialog], [role=alertdialog]');
        if (cartao && t.right > cartao.getBoundingClientRect().right + 1) achados.add(`texto sai do cartão: ${nome(e)}`);
        if (r.right < r.c.right - 2) achados.add(`texto cortado pelo pai: ${nome(e)}`);
      }
      const corte = new DOMRect(Math.max(t.left, r.left), Math.max(t.top, r.top), 0, 0); corte.width = Math.min(t.right, r.right) - corte.x; corte.height = Math.min(t.bottom, r.bottom) - corte.y;
      if (corte.width > 0 && corte.height > 0 && !e.closest('.rd-aviso')) textos.push({ e, t: corte });
    }
    for (const [i, a] of textos.entries()) for (const b of textos.slice(i + 1)) {
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = Math.min(a.t.right, b.t.right) - Math.max(a.t.left, b.t.left), y = Math.min(a.t.bottom, b.t.bottom) - Math.max(a.t.top, b.t.top);
      if (x > 1 && y > 4) achados.add(`textos um sobre o outro: ${nome(a.e)} e ${nome(b.e)}`);
    }
    return [...achados];
  });
}
