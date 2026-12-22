import { Icone } from './Icone';

export function Busca({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (valor: string) => void }) {
  return (
    <label className="rd-busca">
      <Icone nome="buscar" tamanho={18} />
      <input className="rd-entrada" type="search" aria-label={rotulo} placeholder={rotulo} value={valor} onChange={e => aoMudar(e.target.value)} />
    </label>
  );
}
