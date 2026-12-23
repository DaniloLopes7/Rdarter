import { Icone } from '../comum/Icone';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';
import { ICONES_DE_ITEM, iconeDoItem } from './icones-de-item';

export function IconeDoRascunho() {
  const atual = iconeDoItem(usarRascunho(s => s.rascunho.icone));
  return <>
    <TituloDeSecao>Ícone na paleta</TituloDeSecao>
    <div className="rd-icones" role="radiogroup" aria-label="Ícone na paleta">
      {ICONES_DE_ITEM.map(([nome, rotulo]) => (
        <label key={nome} title={rotulo}><input type="radio" name="icone-do-item" aria-label={rotulo} checked={nome === atual} onChange={() => mudarRascunho({ icone: nome })} /><Icone nome={nome} tamanho={21} /></label>
      ))}
    </div>
  </>;
}
