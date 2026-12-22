import type { Elemento } from '../../nucleo/tipos';
import { FILTROS, grupoDoElemento, type Filtro } from './grupos';

export function FiltrosDeElementos({ elementos, atual, aoMudar }: { elementos: readonly Elemento[]; atual: Filtro; aoMudar: (f: Filtro) => void }) {
  return (
    <div className="rd-filtros" role="group" aria-label="Tipo de elemento">
      {FILTROS.map(([filtro, nome]) => (
        <button key={filtro} type="button" aria-pressed={filtro === atual} onClick={() => aoMudar(filtro)}>
          {nome}{'\u00a0 '}{filtro === 'todos' ? elementos.length : elementos.filter(e => grupoDoElemento(e) === filtro).length}
        </button>
      ))}
    </div>
  );
}
