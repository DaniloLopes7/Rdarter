import { memo, useMemo, useRef } from 'react';
import { linhasDaPagina } from '../../nucleo/blocos';
import { temRodape } from '../../nucleo/geometria';
import type { Secao } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { alturaDaFolha } from '../folhas/altura-estimada';
import { usarAltura } from '../folhas/usarAltura';
import { usarPerto } from '../folhas/usarPerto';
import { PaginaLivre } from '../livre/PaginaLivre';
import { BarraDaPagina } from './BarraDaPagina';
import { FolhaAEsperar } from './FolhaAEsperar';
import { PaginaEmFluxo } from './PaginaEmFluxo';
import { usarPresa } from './usarPresa';

/** Uma página e a barra dela. Longe da parte visível, só o lugar e o título ficam: um documento de centenas de páginas inteiro na tela trava a janela. */
export const Folha = memo(function Folha({ secao, indice, total, comeca }: { secao: Secao; indice: number; total: number; /** Já nasce montada, sem esperar a rolagem. */ comeca: boolean }) {
  const caixa = useRef<HTMLDivElement>(null), livre = secao.modo === 'livre';
  const perto = usarPerto(caixa, comeca), presa = usarPresa(secao.blocos, secao.id), montada = perto || presa;
  const rodape = usarDocumento(s => !!s.projeto && temRodape(s.projeto.pagina, secao));
  const altura = usarAltura(() => caixa.current?.lastElementChild, montada && !livre);
  const estimada = useMemo(() => montada || livre ? 0 : alturaDaFolha(linhasDaPagina(secao.blocos)), [montada, livre, secao.blocos]);
  const Pagina = livre ? PaginaLivre : PaginaEmFluxo;
  return (
    <div ref={caixa}>
      {montada ? <>
        <BarraDaPagina secao={secao.id} indice={indice} modo={secao.modo} rodape={rodape} />
        <Pagina secao={secao} indice={indice} total={total} />
      </> : <FolhaAEsperar secao={secao.id} indice={indice} altura={livre ? null : altura.current || estimada} />}
    </div>
  );
});
