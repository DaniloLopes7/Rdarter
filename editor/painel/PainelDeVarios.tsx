import type { Secao } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { PosicaoETamanho } from './PosicaoETamanho';
import { TopoDoPainel } from './TopoDoPainel';

/** Vários blocos da mesma página livre. */
export function PainelDeVarios({ ids }: { ids: readonly string[] }) {
  const secoes = usarDocumento(s => s.projeto?.secoes) ?? [], i = secoes.findIndex(s => s.blocos.some(b => b.id === ids[0])), secao: Secao | undefined = secoes[i];
  if (!secao) return null;
  return <>
    <TopoDoPainel icone="agrupar" titulo={`${ids.length} blocos selecionados`} lugar={`Página ${i + 1}${secao.modo === 'livre' ? ', livre' : ''}`} />
    <PosicaoETamanho secao={secao.id} blocos={secao.blocos.filter(b => ids.includes(b.id))} />
  </>;
}
