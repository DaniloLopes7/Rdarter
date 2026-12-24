import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Guarda a última altura que o elemento teve enquanto `medindo`. Vale 0 antes da primeira medida. */
export function usarAltura(achar: () => Element | null | undefined, medindo: boolean): RefObject<number> {
  const altura = useRef(0), alvo = useRef(achar);
  alvo.current = achar;
  useLayoutEffect(() => {
    const el = medindo ? alvo.current() : null;
    if (!el || typeof ResizeObserver !== 'function') return;
    const o = new ResizeObserver(e => { altura.current = e.at(-1)!.borderBoxSize[0]!.blockSize; });
    o.observe(el);
    return () => o.disconnect();
  }, [medindo]);
  return altura;
}
