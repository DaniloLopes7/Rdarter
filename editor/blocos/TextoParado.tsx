import { useMemo } from 'react';
import { guardarEntrada } from './entrada';
import { limparTexto } from './html-do-texto';

/** O texto fora da edição. Sem TipTap, e com a mesma medida. */
export function TextoParado({ id, html, aoAproximar }: { id: string; html: string; aoAproximar: () => void }) {
  const limpo = useMemo(() => limparTexto(html), [html]);
  return (
    <div
      className="rd-texto" onPointerEnter={aoAproximar} dangerouslySetInnerHTML={{ __html: limpo }}
      onClick={e => { if ((e.target as Element).closest('a')) e.preventDefault(); guardarEntrada(id, e); }}
    />
  );
}
