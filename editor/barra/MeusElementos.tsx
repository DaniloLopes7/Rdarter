import { usarBiblioteca } from '../estado/biblioteca';
import { usarInterface } from '../estado/interface';
import { ItemDeElemento } from './ItemDeElemento';

export function MeusElementos() {
  const elementos = usarBiblioteca(s => s.elementos), aberto = usarInterface(s => s.menu?.tipo === 'elemento' ? s.menu.nome : null);
  return <>{elementos.filter(e => e.tipo !== 'funcao').map(e => <ItemDeElemento key={e.nome} elemento={e} aceso={aberto === e.nome} />)}</>;
}
