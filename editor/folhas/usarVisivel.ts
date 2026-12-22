import { useEffect, useState, type RefObject } from 'react';

/** Diz se o item está na parte visível da coluna que rola, ou a menos de `margem` px dela. */
export function usarVisivel(ref: RefObject<Element | null>, margem = 200): boolean {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Sem a raiz certa, a margem não conta: quem corta é a coluna, e não a janela.
    const o = new IntersectionObserver(e => setVisivel(e.at(-1)!.isIntersecting), { root: el.closest('.rd-corpo'), rootMargin: `${margem}px` });
    o.observe(el);
    return () => o.disconnect();
  }, [ref, margem]);
  return visivel;
}
