import { create } from 'zustand';
import type { Caixa, Guia } from '../../nucleo/livre';
import type { Espaco } from './espacos';

/** O que o mouse está fazendo na página livre. Só existe durante o gesto e não vai para o documento. */
export interface Gesto {
  secao: string;
  tipo: 'mover' | 'redimensionar' | 'laco';
  caixa: Caixa;
  texto?: string;
  guias?: readonly Guia[];
  espacos?: readonly Espaco[];
}
export const usarGesto = create<{ gesto: Gesto | null }>()(() => ({ gesto: null }));
export const porGesto = (gesto: Gesto | null) => usarGesto.setState({ gesto });
