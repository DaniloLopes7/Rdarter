import type { BlocoForma } from '../../nucleo/tipos';
import { estiloDaCaixa } from './estilo';

/** Desenha a forma ocupando a moldura inteira. A opacidade é da moldura, como no PDF. */
export function Forma({ bloco }: { bloco: BlocoForma }) {
  const borderRadius = bloco.forma === 'oval' ? '50%' : bloco.forma === 'linha' ? 0 : bloco.cantos ?? 10;
  return <div data-forma={bloco.forma} style={{ ...estiloDaCaixa(bloco), boxSizing: 'border-box', width: '100%', height: '100%', borderRadius }} />;
}
