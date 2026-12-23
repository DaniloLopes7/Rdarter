import { memo } from 'react';
import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { classes } from '../comum/classes';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import { quandoEditou, textoDasPaginas } from './resumo';

interface Props { projeto: ResumoDeProjeto; aberto: boolean; /** Na janela com todos: folha maior e data da última edição. */ grande?: boolean; aoAbrir: (pasta: string) => void }

export const ProjetoRecente = memo(function ProjetoRecente({ projeto: p, aberto, grande, aoAbrir }: Props) {
  const titulo = p.titulo || 'Sem título', detalhes = [aberto && !grande ? 'Aberto' : textoDasPaginas(p.paginas), p.erros > 0 && `${p.erros} ${p.erros === 1 ? 'erro' : 'erros'}`, grande && quandoEditou(p.editadoEm).replace(/^E/, 'e')].filter(Boolean).join(', ');
  return (
    <button type="button" className={classes('rd-recente', grande && 'rd-recente--grande')} aria-current={aberto || undefined} title={titulo} onClick={() => aoAbrir(p.pasta)}>
      <span className="rd-recente__folha" aria-hidden="true"><MiniaturaDoDocumento projeto={p.projeto} resultados={p.resultados} pasta={p.pasta} largura={grande ? 44 : 30} /></span>
      <span className="rd-recente__texto"><strong className="rd-corta">{titulo}</strong><small className="rd-corta">{detalhes}</small></span>
      {aberto && grande && <span className="rd-recente__aberto">Aberto</span>}
    </button>
  );
});
