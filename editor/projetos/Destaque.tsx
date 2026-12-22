import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { Botao } from '../comum/Botao';
import { Etiqueta } from '../comum/Etiqueta';
import { abrirProjeto } from '../estado/navegacao';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import { quandoEditou, situacaoDe, textoDasPaginas, textoDosBlocos } from './resumo';

const LARGURA = 333.5;

/** O último projeto aberto, com as duas primeiras páginas. */
export function Destaque({ projeto: p }: { projeto: ResumoDeProjeto }) {
  const { tom, texto } = situacaoDe(p);
  return (
    <section className="rd-cartao rd-destaque" aria-label="Continuar">
      <div className="rd-destaque__texto">
        <p>{quandoEditou(p.editadoEm)}</p>
        <h2 className="titulo-destaque">{p.titulo || 'Sem título'}</h2>
        <p className="rd-destaque__conta">{textoDasPaginas(p.paginas)}, {textoDosBlocos(p.blocosR)}</p>
        <Etiqueta tom={tom}>{texto}</Etiqueta>
        <div className="rd-destaque__acoes">
          <Botao grande variante="principal" onClick={() => void abrirProjeto(p.pasta)}>Continuar</Botao>
          <Botao grande onClick={() => void abrirProjeto(p.pasta, 'previa')}>Ver prévia</Botao>
        </div>
      </div>
      <div className="rd-destaque__folhas" aria-hidden="true">
        {p.projeto.secoes.slice(0, 2).map((s, i) => <div key={s.id}><MiniaturaDoDocumento projeto={p.projeto} resultados={p.resultados} pasta={p.pasta} indice={i} largura={LARGURA} /></div>)}
      </div>
    </section>
  );
}
