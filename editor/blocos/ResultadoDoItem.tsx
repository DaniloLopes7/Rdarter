import { useLayoutEffect, useRef } from 'react';
import { htmlDoItem } from '../../nucleo/item';
import type { ResultadoDeBloco } from '../../nucleo/tipos';
import { classes } from '../comum/classes';
import { estiloDaSombra, limparResultado, porNaSombra } from '../folhas/documento-em-sombra';

const ESTILO = `${estiloDaSombra}<style>
:host { font: inherit; color: inherit; background: none; }
.bloco { margin: 0; border-radius: 0; }
.cheio { display: flex; flex-direction: column; height: 100%; }
.cheio > * { flex: none; }
.cheio > .desenho { flex: 1 1 0; min-height: 0; }
.cheio > .desenho img { height: 100%; object-fit: contain; }
</style>`;

/** O que a função devolveu, com o HTML e o CSS do PDF. `cheio`: ocupa a altura de quem o contém. */
export function ResultadoDoItem({ rotulo, resultado, cheio, className }: { rotulo: string; resultado: ResultadoDeBloco; cheio?: boolean; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { partes = [], graficos } = limparResultado(resultado);
    const por = () => { if (caixa.current) porNaSombra(caixa.current, `${ESTILO}<div class="bloco item${cheio ? ' cheio' : ''}">${htmlDoItem(rotulo, partes, graficos)}</div>`); };
    if (!caixa.current?.shadowRoot || !graficos.length) return por();
    // Espera o desenho novo carregar: sem isso, a página pularia a cada ajuste.
    let vale = true;
    void Promise.all(graficos.map(src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); })).then(() => { if (vale) por(); });
    return () => { vale = false; };
  }, [rotulo, resultado, cheio]);
  return <div ref={caixa} data-sombra="" className={classes('rd-feito-em-r', cheio && 'rd-feito-em-r--cheio', className)} />;
}
