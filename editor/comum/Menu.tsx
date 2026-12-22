import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

export interface ItemDeMenu { texto: string; icone: NomeDeIcone; atalho?: string; apaga?: boolean; aoEscolher: () => void }
/** Itens falsos somem: `cond && item` funciona direto. */
export type GrupoDeMenu = (ItemDeMenu | false | null | undefined)[];

interface Props {
  rotulo: string;
  grupos: GrupoDeMenu[];
  /** Medidas de cada menu do protótipo: 244, 260 ou 250 px. */
  tipo?: 'fluxo' | 'livre' | 'elemento';
  style?: CSSProperties;
  className?: string;
  /** Chamado antes da ação do item. */
  aoFechar: () => void;
}

export function Menu({ rotulo, grupos, tipo = 'fluxo', style, className, aoFechar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  // O foco entra no menu e volta para quem o abriu.
  useEffect(() => {
    const antes = document.activeElement;
    caixa.current?.focus({ preventScroll: true });
    return () => { if (antes instanceof HTMLElement && antes.isConnected && (!document.activeElement || document.activeElement === document.body)) antes.focus({ preventScroll: true }); };
  }, []);
  const tecla = (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!passo || !caixa.current) return;
    e.preventDefault(); e.stopPropagation();
    const itens = [...caixa.current.querySelectorAll('button')], agora = itens.findIndex(b => b === document.activeElement);
    itens[agora < 0 ? (passo > 0 ? 0 : itens.length - 1) : (agora + passo + itens.length) % itens.length]?.focus();
  };
  const visiveis = grupos.map(g => g.filter(i => !!i)).filter(g => g.length);
  return (
    <div ref={caixa} tabIndex={-1} role="group" aria-label={rotulo} style={{ outline: 0, ...style }} className={classes('rd-menu', `rd-menu--${tipo}`, className)}
      onKeyDown={tecla} onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
      {visiveis.map((grupo, i) => (
        <div key={i}>
          {grupo.map(item => (
            <button key={item.texto} type="button" className={item.apaga ? 'rd-menu__apaga' : undefined} onClick={() => { aoFechar(); item.aoEscolher(); }}>
              <Icone nome={item.icone} tamanho={18} />{item.texto}{item.atalho && <kbd>{item.atalho}</kbd>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
