import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ToqueDoReact } from 'react';
import { create, useStore } from 'zustand';
import type { SeletorAberto } from '../estado/interface';
import { lerEstado, valorDe, type EstadoDaCor, type Mudanca } from './estado-do-seletor';
import type { Origem } from './origem';

/** Menos que isto, em px, é um clique e não um arraste. */
const FOLGA = 3;
interface Gesto {
  /** Recebe a posição de 0 a 1 dentro de `regua`, e o evento. */
  mover?: (x: number, y: number, e: PointerEvent, regua: DOMRect) => void;
  regua?: Element;
  /** Só começa depois da folga: clicar em uma parada a escolhe, sem mover. */
  comFolga?: boolean;
  /** Controle deslizante nativo: o navegador move, e aqui só se marca o começo e o fim. */
  nativo?: boolean;
}
export interface ControleDaCor {
  estado: EstadoDaCor;
  /** Lê o estado mais novo, para quem responde a vários eventos entre dois desenhos. */
  ler: () => EstadoDaCor;
  mudar: (m: Mudanca) => void;
  escolherParada: (indice: number) => void;
  arrastar: (e: ToqueDoReact<HTMLElement>, g: Gesto) => void;
  ajustar: boolean;
  mudarAjuste: (ligado: boolean) => void;
}

export function usarCor({ alvo, parada }: SeletorAberto, origem: Origem): ControleDaCor {
  const daOrigem = alvo === 'fundo' ? origem.fundo : origem.texto;
  // Uma loja, e não useState: assim a cor daqui e a do documento chegam à tela no mesmo desenho.
  const [loja] = useState(() => create<EstadoDaCor>()(() => lerEstado(daOrigem, alvo, parada)));
  const estado = useStore(loja), [ajustar, setAjustar] = useState(origem.comLeitura);
  const atual = useRef({ origem, ajustar });
  atual.current = { origem, ajustar };
  const gesto = useRef<'arrastando' | 'cancelado' | null>(null), largar = useRef<(() => void) | null>(null);

  // Desfazer, refazer ou cancelar o arraste mudam a origem sem passar por aqui.
  useLayoutEffect(() => { if (daOrigem !== loja.getState().valor) loja.setState(lerEstado(daOrigem, alvo, loja.getState().parada)); }, [daOrigem, alvo, loja]);
  useEffect(() => () => largar.current?.(), []);

  const acoes = useMemo(() => {
    const mudar = (m: Mudanca) => {
      if (gesto.current === 'cancelado') return;
      const novo = { ...loja.getState(), ...m(loja.getState()) }, valor = valorDe(novo), { origem: o, ajustar: ajustarTexto } = atual.current;
      loja.setState({ ...novo, valor });
      if (gesto.current) o.arrastar({ valor, ajustarTexto }); else o.mudar({ valor, ajustarTexto });
    };
    const arrastar = (e: ToqueDoReact<HTMLElement>, { mover, regua, comFolga, nativo }: Gesto) => {
      if (e.button !== 0 || gesto.current) return;
      const alvoDoToque = e.currentTarget, medida = regua ?? alvoDoToque, de = { x: e.clientX, y: e.clientY };
      let andou = !comFolga;
      if (!nativo) { e.preventDefault(); alvoDoToque.focus({ preventScroll: true }); alvoDoToque.setPointerCapture(e.pointerId); }
      gesto.current = 'arrastando';
      const andar = (ev: PointerEvent) => {
        if (gesto.current !== 'arrastando' || (!andou && Math.hypot(ev.clientX - de.x, ev.clientY - de.y) < FOLGA)) return;
        andou = true;
        const r = medida.getBoundingClientRect();
        mover?.(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)), ev, r);
      };
      const parar = () => {
        window.removeEventListener('pointermove', andar); window.removeEventListener('pointerup', parar); window.removeEventListener('pointercancel', parar); window.removeEventListener('keydown', escapar, true);
        if (gesto.current === 'arrastando') atual.current.origem.terminar();
        gesto.current = null; largar.current = null;
      };
      const escapar = (ev: KeyboardEvent) => {
        if (ev.key !== 'Escape') return;
        ev.preventDefault(); ev.stopPropagation();
        atual.current.origem.cancelar();
        gesto.current = 'cancelado';
      };
      window.addEventListener('pointermove', andar); window.addEventListener('pointerup', parar); window.addEventListener('pointercancel', parar); window.addEventListener('keydown', escapar, true);
      largar.current = parar;
      if (andou && mover) andar(e.nativeEvent);
    };
    return {
      ler: loja.getState, mudar, arrastar,
      escolherParada: (indice: number) => { if (loja.getState().parada !== indice) loja.setState({ parada: indice }); },
      mudarAjuste: (ligado: boolean) => {
        setAjustar(ligado);
        if (ligado) atual.current.origem.mudar({ valor: loja.getState().valor, ajustarTexto: true });
      },
    };
  }, [loja]);
  return { ...acoes, estado, ajustar };
}
