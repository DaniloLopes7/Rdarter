import { memo, useMemo, useRef } from 'react';
import type { Bloco } from '../../nucleo/tipos';
import { alturaDasLinhas } from '../folhas/altura-estimada';
import { usarAltura } from '../folhas/usarAltura';
import { usarPerto } from '../folhas/usarPerto';
import { BlocosEmFluxo } from './BlocosEmFluxo';
import { usarPresa } from './usarPresa';

interface Props { linhas: readonly (readonly Bloco[])[]; secao: string; inicio: number; total: number; comeca: boolean }

const mesmas = (a: Props['linhas'], b: Props['linhas']) => a.length === b.length && a.every((l, i) => l.length === b[i]!.length && l.every((x, j) => x === b[i]![j]));

/** Parte de uma página em fluxo muito longa, como a de um .Rmd importado. Longe da parte visível, só guarda o lugar. */
export const Trecho = memo(function Trecho({ linhas, secao, inicio, total, comeca }: Props) {
  const caixa = useRef<HTMLDivElement>(null), blocos = useMemo(() => linhas.flat(), [linhas]);
  const perto = usarPerto(caixa, comeca), presa = usarPresa(blocos), montado = perto || presa;
  const altura = usarAltura(() => caixa.current, montado);
  return (
    <div ref={caixa} className="rd-parte-da-folha" style={montado ? undefined : { height: altura.current || alturaDasLinhas(linhas) }}>
      {montado && <BlocosEmFluxo linhas={linhas} secao={secao} inicio={inicio} total={total} />}
    </div>
  );
}, (a, b) => a.secao === b.secao && a.inicio === b.inicio && a.total === b.total && mesmas(a.linhas, b.linhas));
