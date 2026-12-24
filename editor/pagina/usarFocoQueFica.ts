import { useLayoutEffect, type RefObject } from 'react';

/** O bloco que saiu da tela com o foco dentro, até o fim da mesma atualização. */
let saiu = '';

/** Um bloco que muda de trecho ou de página é montado de novo em outro lugar. O foco vai junto: sem isso, o teclado recomeçaria do início da janela. */
export function usarFocoQueFica(ref: RefObject<HTMLElement | null>, id: string): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (saiu === id) el?.focus({ preventScroll: true });
    return () => {
      if (!el?.contains(document.activeElement)) return;
      saiu = id;
      queueMicrotask(() => { saiu = ''; });
    };
  }, [ref, id]);
}
