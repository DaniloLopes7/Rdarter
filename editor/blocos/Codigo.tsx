import type { BlocoCodigo } from '../../nucleo/tipos';
import { CaixaDeCodigo } from './CaixaDeCodigo';
import { ResultadoDoCodigo } from './ResultadoDoCodigo';

export function Codigo({ bloco, ativo }: { bloco: BlocoCodigo; ativo: boolean }) {
  return <>
    {(bloco.mostrarCodigo !== false || ativo) && <CaixaDeCodigo bloco={bloco} ativo={ativo} />}
    <ResultadoDoCodigo bloco={bloco} ativo={ativo} />
  </>;
}
