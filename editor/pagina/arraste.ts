import type { NomeDeIcone } from '../comum/Icone';
import type { Destino } from '../estado/acoes';

/** `data` do `useDraggable`. A alça ⠿ de um bloco usa o tipo `bloco`. */
export type Arraste =
  | { tipo: 'novo'; nome: string; icone: NomeDeIcone; soltar: (destino: Destino) => void }
  | { tipo: 'bloco'; id: string; nome: string; icone: NomeDeIcone };

/**
 * `data` do `useDroppable`.
 * `bloco`: cada bloco de página em fluxo; solta antes ou depois dele, conforme a metade.
 * `pagina`: a folha em fluxo; solta no fim. `livre`: a folha livre; solta no ponto.
 */
export type LugarDoArraste = { tipo: 'bloco'; secao: string; indice: number; meia?: boolean } | { tipo: 'pagina'; secao: string; blocos: number } | { tipo: 'livre'; secao: string };
