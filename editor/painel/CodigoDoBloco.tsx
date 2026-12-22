import type { BlocoCodigo } from '../../nucleo/tipos';
import { CaixaDeCodigo } from '../blocos/CaixaDeCodigo';
import { ProblemasDoR } from '../blocos/ProblemasDoR';
import { resultadoVisivel } from '../blocos/mensagens-do-r';
import { usarNota } from '../blocos/usarNota';
import { Cartao } from '../comum/Cartao';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { usarResultados } from '../estado/resultados';

/** Na página livre o código é editado aqui: na folha ele pode estar escondido ou pequeno. */
export function CodigoDoBloco({ bloco: b }: { bloco: BlocoCodigo }) {
  const alterado = usarResultados(s => !!s.alterados[b.id]), nota = usarNota(b, true), r = resultadoVisivel(b, usarResultados(s => s.porBloco[b.id]), alterado);
  return <>
    <TituloDeSecao>Código do bloco</TituloDeSecao>
    <Cartao className="rd-codigo-do-bloco">
      <CaixaDeCodigo bloco={b} ativo idDoCampo="editar-aqui" />
      {r && <ProblemasDoR bloco={b} resultado={r} />}
      {nota && <p className="rd-nota" role="status">{nota}</p>}
    </Cartao>
  </>;
}
