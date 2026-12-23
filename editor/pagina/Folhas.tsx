import { memo } from 'react';
import { temRodape } from '../../nucleo/geometria';
import type { Secao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { adicionarPagina } from '../estado/acoes';
import { abrirModelos } from '../estado/modelos-de-pagina';
import { usarDocumento } from '../estado/documento';
import { PaginaLivre } from '../livre/PaginaLivre';
import { BarraDaPagina } from './BarraDaPagina';
import { PaginaEmFluxo } from './PaginaEmFluxo';

const Folha = memo(function Folha({ secao, indice, total }: { secao: Secao; indice: number; total: number }) {
  const Pagina = secao.modo === 'livre' ? PaginaLivre : PaginaEmFluxo;
  const rodape = usarDocumento(s => !!s.projeto && temRodape(s.projeto.pagina, secao));
  return (
    <div>
      <BarraDaPagina secao={secao.id} indice={indice} modo={secao.modo} rodape={rodape} />
      <Pagina secao={secao} indice={indice} total={total} />
    </div>
  );
});

/** Todas as páginas do documento. Uma mudança redesenha só a folha em que ela aconteceu. */
export function Folhas() {
  const secoes = usarDocumento(s => s.projeto?.secoes);
  if (!secoes) return null;
  return <>
    {secoes.map((secao, i) => <Folha key={secao.id} secao={secao} indice={i} total={secoes.length} />)}
    <div className="rd-adicionar-pagina">
      <button type="button" onClick={() => adicionarPagina('fluxo')}><Icone nome="mais" tamanho={17} />Página em fluxo</button>
      <button type="button" onClick={() => adicionarPagina('livre')}><Icone nome="mais" tamanho={17} />Página livre</button>
      <button type="button" onClick={abrirModelos}><Icone nome="modelo" tamanho={17} />Página de um modelo</button>
    </div>
  </>;
}
