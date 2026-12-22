import { useEffect, type RefObject } from 'react';

/** Janela modal: o foco entra nela, o Tab dá a volta lá dentro e, ao fechar, volta para onde estava. */
export function usarFocoPreso(caixa: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = caixa.current, antes = document.activeElement;
    if (!el) return;
    (el.querySelector<HTMLElement>('[data-foco]') ?? el).focus({ preventScroll: true });
    const tab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const itens = [...el.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], summary, [tabindex="0"]')].filter(i => !i.hasAttribute('disabled') && i.getClientRects().length);
      const primeiro = itens[0], ultimo = itens.at(-1), agora = document.activeElement;
      if (!primeiro || !ultimo) return e.preventDefault();
      if (e.shiftKey ? agora === primeiro || agora === el : agora === ultimo) { e.preventDefault(); (e.shiftKey ? ultimo : primeiro).focus(); }
    };
    el.addEventListener('keydown', tab);
    return () => { el.removeEventListener('keydown', tab); if (antes instanceof HTMLElement && antes.isConnected) antes.focus({ preventScroll: true }); };
  }, [caixa]);
}
