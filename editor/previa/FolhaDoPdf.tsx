import { memo, useEffect, useRef } from 'react';
import { usarVisivel } from '../folhas/usarVisivel';
import type { PdfAberto } from './leitor-de-pdf';

interface Props { pdf: PdfAberto | null; /** A partir de 1. */ numero: number; largura: number; altura: number; id?: string; nome?: string }

function esvaziar(el: HTMLElement) {
  // Largura zero devolve a memória na hora, sem esperar a coleta.
  for (const c of el.querySelectorAll('canvas')) { c.width = 0; c.remove(); }
}

/** Uma página do PDF, desenhada só perto da parte visível. O desenho antigo fica até o novo terminar. */
export const FolhaDoPdf = memo(function FolhaDoPdf({ pdf, numero, largura, altura, id, nome }: Props) {
  const caixa = useRef<HTMLDivElement>(null), visivel = usarVisivel(caixa, 400);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    if (!visivel) return esvaziar(el);
    if (!pdf || numero > pdf.paginas) return;
    const desenho = pdf.desenhar(numero, largura * devicePixelRatio);
    let valeu = true;
    desenho.pronto.then(canvas => {
      if (!canvas) return;
      if (!valeu) { canvas.width = 0; return; }
      esvaziar(el); el.append(canvas);
    }).catch((e: unknown) => { if (valeu) console.warn('Página não desenhada', e); });
    return () => { valeu = false; desenho.cancelar(); };
  }, [visivel, pdf, numero, largura]);
  useEffect(() => { const el = caixa.current; return () => { if (el) esvaziar(el); }; }, []);
  return <div ref={caixa} id={id} className="rd-folha-pdf" role={nome ? 'img' : undefined} aria-label={nome} style={{ width: largura, height: altura }} />;
});
