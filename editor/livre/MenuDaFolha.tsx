import { useEffect, useRef, type ReactNode } from 'react';
import { fecharMenu } from '../estado/interface';

/** Lugar do menu na folha. Um clique fora fecha, e o menu fica inteiro à vista ao abrir. */
export function MenuDaFolha({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    caixa.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const folha = caixa.current?.closest<HTMLElement>('[data-folha]');
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) fecharMenu(); };
    document.addEventListener('pointerdown', fora, true);
    return () => {
      document.removeEventListener('pointerdown', fora, true);
      // O botão que abriu o menu saiu da tela: sem isto, o foco cairia no começo da janela.
      if (document.activeElement === document.body) folha?.focus({ preventScroll: true });
    };
  }, []);
  return <div ref={caixa} className="rd-livre__menu" style={{ left: x, top: y }} onDoubleClick={e => e.stopPropagation()} onContextMenu={e => { e.preventDefault(); e.stopPropagation(); }}>{children}</div>;
}
