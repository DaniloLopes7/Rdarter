import { memo } from 'react';
import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { Etiqueta } from '../comum/Etiqueta';
import { abrirProjeto } from '../estado/navegacao';
import { duplicarProjeto, excluirProjeto } from '../estado/projetos';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import { quandoEditou, situacaoDe, textoDasPaginas } from './resumo';

export const LinhaDoProjeto = memo(function LinhaDoProjeto({ projeto: p }: { projeto: ResumoDeProjeto }) {
  const { tom, texto } = situacaoDe(p), titulo = p.titulo || 'Sem título';
  return (
    <li className="rd-projeto">
      <button type="button" className="rd-projeto__abrir" onClick={() => void abrirProjeto(p.pasta)}>
        <span className="rd-projeto__folha" aria-hidden="true"><MiniaturaDoDocumento projeto={p.projeto} resultados={p.resultados} pasta={p.pasta} largura={48} /></span>
        <span className="rd-corta rd-projeto__titulo" title={titulo}>{titulo}</span>
        <span className="rd-so-larga rd-projeto__paginas">{textoDasPaginas(p.paginas)}</span>
        <span className="rd-projeto__situacao"><Etiqueta tom={tom}>{texto}</Etiqueta></span>
        <span className="rd-so-larga rd-projeto__quando">{quandoEditou(p.editadoEm)}</span>
      </button>
      <BotaoDeIcone icone="duplicar" nome={`Duplicar ${titulo}`} title="Duplicar" onClick={() => void duplicarProjeto(p.pasta)} />
      <BotaoDeIcone icone="excluir" nome={`Excluir ${titulo}`} title="Excluir" onClick={() => void excluirProjeto(p.pasta)} />
    </li>
  );
});
