import { useMemo } from 'react';
import type { BlocoCodigo } from '../../nucleo/tipos';
import { CodigoR } from '../comum/CodigoR';
import { usarResultados } from '../estado/resultados';
import { guardarEntrada } from './entrada';
import { resultadoVisivel } from './mensagens-do-r';
import { sobDemanda } from './sobDemanda';

const editorDeCodigo = sobDemanda(() => import('./EditorDeCodigo'));
const nenhuma: number[] = [];

/** O código com a linha do erro marcada. O CodeMirror só existe enquanto `ativo`. */
export function CaixaDeCodigo({ bloco, ativo, idDoCampo }: { bloco: BlocoCodigo; ativo: boolean; idDoCampo?: string }) {
  const Editor = editorDeCodigo.usar(ativo)?.modulo, tamanho = bloco.estilo?.tamanhoCodigo ?? 14;
  const erros = usarResultados(s => resultadoVisivel(bloco, s.porBloco[bloco.id], !!s.alterados[bloco.id])?.erros);
  const linhas = useMemo(() => erros?.length ? erros.map(e => e.linha) : nenhuma, [erros]);
  if (Editor) return <Editor id={bloco.id} codigo={bloco.r} linhasComErro={linhas} tamanho={tamanho} idDoCampo={idDoCampo} />;
  return <div onPointerEnter={editorDeCodigo.carregar} onClick={e => guardarEntrada(bloco.id, e)}><CodigoR codigo={bloco.r} linhasComErro={linhas} tamanho={tamanho} /></div>;
}
