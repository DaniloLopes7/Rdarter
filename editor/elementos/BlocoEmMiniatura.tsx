import { useMemo } from 'react';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { projetoParaHtml } from '../../nucleo/json-para-qmd';
import type { Bloco } from '../../nucleo/tipos';
import estilosDoDocumento from '../../estilos/documento.css?inline';
import { ElementoIsolado } from '../blocos/ElementoIsolado';
import { barrasDoCodigo } from './grupos';
import { BarrasDoCodigo } from './BarrasDoCodigo';

/** Bloco salvo como elemento, com a aparência que ele tem no documento. Gráfico que depende do R aparece como código. */
export function BlocoEmMiniatura({ bloco }: { bloco: Bloco }) {
  const barras = bloco.tipo === 'codigo' ? barrasDoCodigo(bloco.r) : null;
  const html = useMemo(() => projetoParaHtml({ formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: PAGINA_PADRAO, secoes: [{ id: 'q', modo: 'fluxo', blocos: [bloco] }] }, {}, {}, t => t), [bloco]);
  if (barras) return <BarrasDoCodigo valores={barras} />;
  return <ElementoIsolado html={html.replaceAll('{{', '{&#123;')} css={estilosDoDocumento} />;
}
