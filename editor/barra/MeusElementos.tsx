import { usarBiblioteca } from '../estado/biblioteca';
import { usarInterface } from '../estado/interface';
import { ItemDeElemento } from './ItemDeElemento';

/** Tudo o que a pessoa guardou, seja feito com HTML e CSS, com um bloco ou com uma função em R. */
export function MeusElementos() {
  const elementos = usarBiblioteca(s => s.elementos), aberto = usarInterface(s => s.menu?.tipo === 'elemento' ? s.menu.nome : null);
  return <>{elementos.map(e => <ItemDeElemento key={e.nome} elemento={e} aceso={aberto === e.nome} />)}</>;
}
