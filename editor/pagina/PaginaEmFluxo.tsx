import { useDroppable } from '@dnd-kit/core';
import type { Secao } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { selecionar } from '../estado/interface';
import { AdicionarNoFim } from './AdicionarNoFim';
import { BlocoEmFluxo } from './BlocoEmFluxo';
import type { LugarDoArraste } from './arraste';
import './pagina.css';

/** Folha que cresce com o conteúdo. Digitar em um bloco redesenha só ele: os outros são memorizados. */
export function PaginaEmFluxo({ secao, indice, total }: { secao: Secao; indice: number; total: number }) {
  const { setNodeRef } = useDroppable({ id: `pagina:${secao.id}`, data: { tipo: 'pagina', secao: secao.id, blocos: secao.blocos.length } satisfies LugarDoArraste });
  const daFolha = usarDocumento(s => s.projeto?.pagina.fundo), fundo = secao.fundo ?? daFolha;
  const comNumero = usarDocumento(s => !!s.projeto?.pagina.rodape.numero);
  let coluna = 0;
  return (
    <div ref={setNodeRef} className="rd-papel" style={fundo ? { background: fundo } : undefined} onClick={e => { if (e.target === e.currentTarget) selecionar([], secao.id); }}>
      {secao.blocos.map((bloco, i) => {
        // Meia página: a segunda da linha recebe a marca de soltar do lado, e não em cima.
        coluna = bloco.largura === 'meia' ? (coluna === 1 ? 2 : 1) : 0;
        return <BlocoEmFluxo key={bloco.id} bloco={bloco} secao={secao.id} indice={i} ultimo={i === secao.blocos.length - 1} aDireita={coluna === 2} />;
      })}
      {indice === total - 1 && <AdicionarNoFim secao={secao.id} indice={secao.blocos.length} />}
      <div className="rd-papel__pe">{comNumero && `Página ${indice + 1} de ${total}`}</div>
    </div>
  );
}
