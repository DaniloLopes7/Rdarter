import { useEffect, useState, type RefObject } from 'react';

/** Vira verdadeiro quando a peça chega perto da área visível, e assim fica. */
export function usarVisivel(ref: RefObject<Element | null>): boolean {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visivel) return;
    const olho = new IntersectionObserver(vistos => { if (vistos.some(v => v.isIntersecting)) setVisivel(true); }, { rootMargin: '240px' });
    olho.observe(el);
    return () => olho.disconnect();
  }, [ref, visivel]);
  return visivel;
}
