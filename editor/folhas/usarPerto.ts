import { startTransition, useEffect, useState, type RefObject } from 'react';

/** Distância da parte visível, em px, em que um pedaço do documento entra na tela e em que sai. A folga entre as duas evita montar e desmontar a cada volta da rolagem. */
const ENTRA = 1200, SAI = 3600;

type Ouvinte = (perto: boolean, aVista: boolean) => void;
interface Vigia { ouvintes: Map<Element, Ouvinte>; observadores: IntersectionObserver[] }
const vigias = new WeakMap<Element, Vigia>();

/** Dois observadores por coluna que rola, e não por pedaço: um documento tem centenas. */
function vigiar(coluna: Element, el: Element, ouvinte: Ouvinte): () => void {
  let v = vigias.get(coluna);
  if (!v) {
    const ouvintes = new Map<Element, Ouvinte>();
    const criar = (margem: number, avisar: (e: IntersectionObserverEntry) => void) =>
      new IntersectionObserver(l => l.forEach(avisar), { root: coluna, rootMargin: `${margem}px 0px` });
    v = { ouvintes, observadores: [
      criar(ENTRA, e => {
        const r = e.boundingClientRect, tela = e.rootBounds;
        if (e.isIntersecting) ouvintes.get(e.target)?.(true, !tela || (r.top < tela.bottom - ENTRA && r.bottom > tela.top + ENTRA));
      }),
      criar(SAI, e => { if (!e.isIntersecting) ouvintes.get(e.target)?.(false, false); }),
    ] };
    vigias.set(coluna, v);
  }
  const { ouvintes, observadores } = v;
  ouvintes.set(el, ouvinte);
  for (const o of observadores) o.observe(el);
  return () => { ouvintes.delete(el); for (const o of observadores) o.unobserve(el); };
}

/** O pedaço do documento está perto da parte visível? Com o foco dentro dele, continua montado: desmontar perderia o que a pessoa está digitando. */
export function usarPerto(ref: RefObject<Element | null>, comeca: boolean): boolean {
  const [perto, setPerto] = useState(comeca);
  useEffect(() => {
    const el = ref.current, coluna = el?.closest('.rd-corpo');
    if (!el || !coluna || typeof IntersectionObserver !== 'function') return setPerto(true);
    let longe = false;
    const sair = () => { if (longe && !el.contains(document.activeElement)) setPerto(false); };
    // Ao trocar de janela o campo também avisa que perdeu o foco, mas continua sendo o ativo do documento.
    const aoPerderFoco = () => { if (longe) setTimeout(sair); };
    const soltar = vigiar(coluna, el, (agora, aVista) => {
      longe = !agora;
      if (longe) sair();
      else if (aVista) setPerto(true);
      // Fora da vista não há pressa: o React monta aos poucos e deixa passar o que a pessoa faz.
      else startTransition(() => setPerto(true));
    });
    el.addEventListener('focusout', aoPerderFoco);
    return () => { soltar(); el.removeEventListener('focusout', aoPerderFoco); };
  }, [ref]);
  return perto;
}
