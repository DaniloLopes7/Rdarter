import type { Bloco } from '../../nucleo/tipos';
import { BlocoEmFluxo } from './BlocoEmFluxo';

/** `linhas` começa na posição `inicio` da página, que tem `total` blocos. */
export function BlocosEmFluxo({ linhas, secao, inicio, total }: { linhas: readonly (readonly Bloco[])[]; secao: string; inicio: number; total: number }) {
  let indice = inicio - 1;
  // Meia página: a segunda da linha recebe a marca de soltar do lado, e não em cima.
  return linhas.flatMap(linha => linha.map((bloco, coluna) => {
    indice++;
    return <BlocoEmFluxo key={bloco.id} bloco={bloco} secao={secao} indice={indice} ultimo={indice === total - 1} aDireita={coluna === 1} />;
  }));
}
