import type { BlocoCodigo } from '../../nucleo/tipos';
import { usarResultados } from '../estado/resultados';
import { ProblemasDoR } from './ProblemasDoR';
import { resultadoVisivel } from './mensagens-do-r';
import { usarNota } from './usarNota';

/** Saída, erros, avisos, gráficos e a nota do pé, na ordem do protótipo. */
export function ResultadoDoCodigo({ bloco, ativo }: { bloco: BlocoCodigo; ativo: boolean }) {
  const alterado = usarResultados(s => !!s.alterados[bloco.id]), notaDoBloco = usarNota(bloco, ativo), nota = bloco.moldura ? '' : notaDoBloco;
  const r = resultadoVisivel(bloco, usarResultados(s => s.porBloco[bloco.id]), alterado), mostrar = r && bloco.mostrarResultado !== false;
  const tamanho = bloco.estilo?.tamanhoCodigo ?? 14, letra = tamanho === 14 ? undefined : { fontSize: tamanho, lineHeight: `${tamanho + 8}px` };
  return <>
    {mostrar && r.saida.length > 0 && <div className="rd-resultado" style={letra}>{r.saida.join('\n')}</div>}
    {r && <ProblemasDoR bloco={bloco} resultado={r} />}
    {mostrar && r.graficos.map((src, i) => <div key={i} className="rd-grafico"><img src={src} alt="Gráfico gerado pelo código R" draggable={false} /></div>)}
    {nota && <p className="rd-nota" role="status" data-so-no-editor="">{nota}</p>}
  </>;
}
