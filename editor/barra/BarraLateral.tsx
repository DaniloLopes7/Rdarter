import type { ReactNode } from 'react';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { Marca } from '../comum/Marca';
import { BotaoDoTema } from './BotaoDoTema';
import { EstadoDoR } from './EstadoDoR';

/** Primeira coluna: marca em cima, estado do R embaixo e, no meio, o que a tela puser. */
export function BarraLateral({ children }: { children: ReactNode }) {
  return (
    <Coluna aria-label="Barra lateral">
      <div className="rd-cabecalho rd-cabecalho--marca"><Marca />RDarter</div>
      <Corpo tipo="lateral">{children}<div className="rd-lateral__pe"><EstadoDoR /><BotaoDoTema /></div></Corpo>
    </Coluna>
  );
}
