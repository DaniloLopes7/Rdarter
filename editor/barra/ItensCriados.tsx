import type { ElementoDeFuncao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { iconeDoItem } from '../elementos/icones-de-item';
import { inserirElemento, novoItem } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { usarInterface } from '../estado/interface';
import { abrirMenuDoElemento } from '../janelas/abrirMenuDoElemento';
import { BlocoDaPaleta } from './BlocoDaPaleta';

/** Itens da paleta que a pessoa fez com uma função em R. */
export function ItensCriados() {
  const elementos = usarBiblioteca(s => s.elementos), aberto = usarInterface(s => s.menu?.tipo === 'elemento' ? s.menu.nome : null);
  return (
    <div className="rd-paleta">
      {elementos.filter((e): e is ElementoDeFuncao => e.tipo === 'funcao').map(e => {
        const icone = iconeDoItem(e.icone);
        return <BlocoDaPaleta key={e.nome} id={`item:${e.nome}`} nome={e.rotulo} icone={icone} aceso={aberto === e.nome} arraste={{ tipo: 'novo', nome: e.rotulo, icone, soltar: destino => inserirElemento(e, destino) }} aoClicar={() => inserirElemento(e)} aoAbrirMenu={ev => abrirMenuDoElemento(ev, e)} />;
      })}
      <button type="button" className="rd-paleta__criar" onClick={novoItem}><Icone nome="mais" tamanho={20} />Criar item</button>
    </div>
  );
}
