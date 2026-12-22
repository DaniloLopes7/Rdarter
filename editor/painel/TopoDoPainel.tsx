import { Icone, type NomeDeIcone } from '../comum/Icone';
import { selecionar } from '../estado/interface';

/** Diz o que está selecionado e onde. O X volta para o documento. */
export function TopoDoPainel({ icone, titulo, lugar }: { icone: NomeDeIcone; titulo: string; lugar: string }) {
  return (
    <div className="rd-topo-do-bloco">
      <span className="rd-topo-do-bloco__icone"><Icone nome={icone} tamanho={21} /></span>
      <div className="rd-topo-do-bloco__nome"><h2 className="rd-corta" title={titulo}>{titulo}</h2>{lugar}</div>
      <button type="button" aria-label="Fechar e ver o documento" title="Ver o documento" onClick={() => selecionar([])}><Icone nome="fechar" tamanho={18} /></button>
    </div>
  );
}
