import { memo, useLayoutEffect, useRef } from 'react';
import { usarBiblioteca } from '../estado/biblioteca';
import { alturaEmPx, folhaEmHtml, larguraEmPx, porNaSombra, type Documento } from './documento-em-sombra';
import { usarVisivel } from './usarVisivel';

interface Props extends Omit<Documento, 'elementos'> {
  /** Página, a partir de zero. */
  indice?: number;
  /** Largura na tela, em px. A altura segue a proporção do papel. */
  largura: number;
}

/** Uma página do documento de verdade, montada só enquanto está à vista. */
export const MiniaturaDoDocumento = memo(function MiniaturaDoDocumento({ projeto, resultados, pasta, indice = 0, largura }: Props) {
  const caixa = useRef<HTMLDivElement>(null), visivel = usarVisivel(caixa, pasta === null ? 0 : undefined), elementos = usarBiblioteca(s => s.elementos);
  const escala = largura / larguraEmPx(projeto.pagina);
  useLayoutEffect(() => {
    if (caixa.current) porNaSombra(caixa.current, visivel ? folhaEmHtml({ projeto, resultados, elementos, pasta }, indice, escala) : '');
  }, [visivel, projeto, resultados, elementos, pasta, indice, escala]);
  return <div ref={caixa} aria-hidden="true" inert className="rd-mini-folha" style={{ width: largura, height: alturaEmPx(projeto.pagina) * escala }} />;
});
