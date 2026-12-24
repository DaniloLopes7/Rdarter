import { useMemo } from 'react';
import type { BlocoCodigo } from '../../nucleo/tipos';
import { CaixaDeCodigo } from './CaixaDeCodigo';
import { ElementoIsolado } from './ElementoIsolado';
import { ResultadoDoCodigo } from './ResultadoDoCodigo';

export function Codigo({ bloco, ativo }: { bloco: BlocoCodigo; ativo: boolean }) {
  const { caixa } = bloco, fontes = useMemo(() => ({ ...caixa?.copia.fontes, ...caixa?.fontes }), [caixa?.copia.fontes, caixa?.fontes]);
  const conteudo = <>
    {(bloco.mostrarCodigo !== false || ativo) && <CaixaDeCodigo bloco={bloco} ativo={ativo} />}
    <ResultadoDoCodigo bloco={bloco} ativo={ativo} />
  </>;
  return caixa ? <ElementoIsolado html={caixa.copia.html} css={caixa.copia.css} campos={caixa.campos} exemplo={caixa.copia.exemplo} fontes={fontes}><div className="rd-na-caixa">{conteudo}</div></ElementoIsolado> : conteudo;
}
