import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { linhasDaPagina } from '../../nucleo/blocos';
import type { Secao } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { selecionar } from '../estado/interface';
import { AdicionarNoFim } from './AdicionarNoFim';
import { BlocosEmFluxo } from './BlocosEmFluxo';
import { Trecho } from './Trecho';
import type { LugarDoArraste } from './arraste';
import './pagina.css';

/** Acima deste número de linhas, a página é montada em trechos. */
const LINHAS_DE_UMA_VEZ = 40, LINHAS_POR_TRECHO = 15;

/** Folha que cresce com o conteúdo. Digitar em um bloco redesenha só ele: os outros são memorizados. */
export function PaginaEmFluxo({ secao, indice, total }: { secao: Secao; indice: number; total: number }) {
  const { setNodeRef } = useDroppable({ id: `pagina:${secao.id}`, data: { tipo: 'pagina', secao: secao.id, blocos: secao.blocos.length } satisfies LugarDoArraste });
  const daFolha = usarDocumento(s => s.projeto?.pagina.fundo), fundo = secao.fundo ?? daFolha;
  const comNumero = usarDocumento(s => !!s.projeto?.pagina.rodape.numero);
  const { blocos } = secao, linhas = useMemo(() => linhasDaPagina(blocos), [blocos]);
  const trechos = useMemo(() => {
    if (linhas.length <= LINHAS_DE_UMA_VEZ) return null;
    let inicio = 0;
    return Array.from({ length: Math.ceil(linhas.length / LINHAS_POR_TRECHO) }, (_, i) => {
      const parte = linhas.slice(i * LINHAS_POR_TRECHO, (i + 1) * LINHAS_POR_TRECHO), t = { linhas: parte, inicio };
      inicio += parte.reduce((n, l) => n + l.length, 0);
      return t;
    });
  }, [linhas]);
  return (
    <div ref={setNodeRef} className="rd-papel" style={fundo ? { background: fundo } : undefined} onClick={e => { if (e.target === e.currentTarget) selecionar([], secao.id); }}>
      {trechos ? trechos.map((t, i) => <Trecho key={i} {...t} secao={secao.id} total={blocos.length} comeca={!i} />)
        : <BlocosEmFluxo linhas={linhas} secao={secao.id} inicio={0} total={blocos.length} />}
      {indice === total - 1 && <AdicionarNoFim secao={secao.id} indice={secao.blocos.length} />}
      <div className="rd-papel__pe">{comNumero && `Página ${indice + 1} de ${total}`}</div>
    </div>
  );
}
