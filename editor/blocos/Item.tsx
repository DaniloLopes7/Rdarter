import type { BlocoItem } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { iconeDoItem } from '../elementos/icones-de-item';
import { usarBiblioteca } from '../estado/biblioteca';
import { usarResultados } from '../estado/resultados';
import { ProblemasDoR } from './ProblemasDoR';
import { ResultadoDoItem } from './ResultadoDoItem';
import { usarNota } from './usarNota';

export function Item({ bloco, ativo }: { bloco: BlocoItem; ativo: boolean }) {
  const r = usarResultados(s => s.porBloco[bloco.id]), testando = usarResultados(s => s.testando), nota = usarNota(bloco, ativo);
  const icone = usarBiblioteca(s => s.elementos.find(e => e.nome === bloco.modelo)), tem = !!r && r.graficos.length + (r.partes?.length ?? 0) > 0;
  return <>
    {tem && <ResultadoDoItem rotulo={bloco.rotulo} resultado={r} cheio={!!bloco.moldura && !bloco.moldura.alturaAutomatica} />}
    {!tem && !r?.erros.length && r?.status !== 'tempo' && (
      <div className="rd-feito-em-r--vazio" data-so-no-editor="">
        <Icone nome={iconeDoItem(icone?.tipo === 'funcao' ? icone.icone : undefined)} tamanho={24} />{bloco.rotulo}
        <small>{r ? 'A função não desenhou nem devolveu nada' : testando ? 'Desenhando…' : nota || 'Ainda não foi desenhado'}</small>
      </div>
    )}
    {r && <ProblemasDoR bloco={bloco} resultado={r} />}
    {tem && nota && !bloco.moldura && <p className="rd-nota" role="status" data-so-no-editor="">{nota}</p>}
  </>;
}
