import { useLayoutEffect, useMemo, useRef } from 'react';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import type { BlocoCodigo } from '../../nucleo/tipos';
import { usarResultados } from '../estado/resultados';
import { corpoDoDocumento, estiloDaSombra, porNaSombra } from '../folhas/documento-em-sombra';
import { guardarEntrada } from './entrada';
import { resultadoVisivel } from './mensagens-do-r';

/** Código e resultado no cartão pronto ou na caixa da pessoa, pela mesma função que monta o PDF. */
export function CartaoDeCodigo({ bloco }: { bloco: BlocoCodigo }) {
  const caixa = useRef<HTMLDivElement>(null), r = resultadoVisivel(bloco, usarResultados(s => s.porBloco[bloco.id]), usarResultados(s => !!s.alterados[bloco.id]));
  const html = useMemo(() => {
    const { moldura: _, escala: __, largura: ___, ...solto } = bloco;
    return corpoDoDocumento({
      projeto: { formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: PAGINA_PADRAO, secoes: [{ id: 's', modo: 'fluxo', blocos: [solto] }] },
      resultados: r ? { [bloco.id]: r } : {}, elementos: [], pasta: null,
    });
  }, [bloco, r]);
  useLayoutEffect(() => { if (caixa.current) porNaSombra(caixa.current, `${estiloDaSombra}<style>:host { background: none } .fluxo > .bloco { margin: 0 } .fluxo { overflow: visible }</style>${html}`); }, [html]);
  return <div ref={caixa} data-sombra="" role="img" aria-label={`Código R: ${bloco.titulo ?? bloco.r}`} onClick={e => guardarEntrada(bloco.id, e)} />;
}
