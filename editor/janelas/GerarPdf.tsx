import { useRef } from 'react';
import { Botao } from '../comum/Botao';
import { Detalhes } from '../comum/Detalhes';
import { Etapas, type Etapa } from '../comum/Etapas';
import { Icone } from '../comum/Icone';
import { usarDocumento } from '../estado/documento';
import { avisar, type JanelaDoPdf } from '../estado/interface';
import { gerarPdf, irPara, mostrarBloco } from '../estado/navegacao';
import { fecharPdf } from '../estado/pdf';
import { usarCortes } from '../estado/problemas';
import { usarResultados } from '../estado/resultados';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import type { Resposta } from '../../nucleo/contrato';
import { pedir, ponte } from '../ponte';
import { usarFocoPreso } from './usarFocoPreso';
import './gerar-pdf.css';

const ETAPAS = ['Montar o documento', 'Rodar o código R', 'Aplicar estilos e elementos', 'Gravar o PDF'];

export function etapasDoPdf({ etapa, situacao, mensagem }: Pick<JanelaDoPdf, 'etapa' | 'situacao' | 'mensagem'>): Etapa[] {
  return ETAPAS.map((nome, i) => {
    const n = i + 1;
    if (situacao === 'pronto' || n < etapa) return { nome, situacao: 'feita' };
    if (n > etapa) return { nome, situacao: 'esperando' };
    return situacao === 'erro' ? { nome, situacao: 'falhou', detalhe: mensagem } : { nome, situacao: 'agora' };
  });
}
async function noSistema(pedido: Promise<Resposta<null>>) {
  const r = await pedir(pedido);
  if (!r.ok) avisar(r.mensagem, 'Fechar');
}

/** A moldura só monta este componente com `interface.pdf` preenchido. */
export default function GerarPdf({ pdf }: { pdf: JanelaDoPdf }) {
  const caixa = useRef<HTMLDivElement>(null), projeto = usarDocumento(s => s.projeto), pasta = usarDocumento(s => s.pasta), resultados = usarResultados(s => s.porBloco);
  const semR = usarResultados(s => s.situacao.estado === 'ausente'), cortes = usarCortes(), { situacao, bloco, arquivo, paginas = 0 } = pdf;
  usarFocoPreso(caixa);
  const erro = situacao === 'erro', pronto = situacao === 'pronto';
  const texto = pronto ? pdf.nome : !erro ? 'Leva alguns segundos.'
    : bloco && pdf.etapa === 2 ? 'Um bloco de R parou com erro. Corrija e gere de novo.'
    : bloco ? 'Um bloco impede a montagem do documento. Corrija e gere de novo.'
    : semR ? 'O app precisa do R para gerar o PDF.' : 'Veja o que houve e tente de novo.';
  return (
    <div className="rd-veu">
      <div ref={caixa} tabIndex={-1} className="rd-gerar" role="dialog" aria-modal="true" aria-labelledby="gerar-pdf-titulo">
        <div className="rd-gerar__folha" aria-hidden="true">{projeto && <div><MiniaturaDoDocumento projeto={projeto} resultados={resultados} pasta={pasta} largura={286} /></div>}</div>
        <div className="rd-gerar__texto">
          <h2 id="gerar-pdf-titulo" role="status" className="titulo-resultado">{pronto ? 'PDF pronto' : erro ? 'O PDF não foi gerado' : 'Gerando o PDF'}</h2>
          <p>{texto}</p>
          <p className="rd-gerar__conta">{pronto && `${paginas} ${paginas === 1 ? 'página' : 'páginas'}, ${projeto?.pagina.tamanho}, salvo em ${pdf.pastaCurta}`}</p>
          {pronto && cortes.length > 0 && (
            <div role="status" className="rd-gerar__corte"><Icone nome="aviso" /><span>Um ou mais blocos passaram da moldura e saíram cortados.</span><Botao onClick={() => { fecharPdf(); mostrarBloco(cortes[0]!.bloco); }}>Ver</Botao></div>
          )}
          <Etapas etapas={etapasDoPdf(pdf)} />
          {erro && <Detalhes partes={[pdf.detalhes]} />}
          <div className="rd-gerar__acoes">
            {pronto && arquivo && <div>
              <Botao grande quadrado icone="ver" aria-label="Abrir PDF" onClick={() => void noSistema(ponte().pdf.abrir(arquivo))} />
              <Botao grande quadrado icone="projetos" aria-label="Mostrar na pasta" onClick={() => void noSistema(ponte().pdf.mostrarNaPasta(arquivo))} />
            </div>}
            <Botao className="rd-gerar__outra" onClick={() => { fecharPdf(); if (pronto) irPara('projetos'); }}>{pronto ? 'Voltar aos projetos' : erro ? 'Fechar' : 'Cancelar'}</Botao>
            {pronto && <Botao variante="principal" onClick={fecharPdf}>Concluir</Botao>}
            {erro && (bloco
              ? <Botao variante="principal" onClick={() => { fecharPdf(); mostrarBloco(bloco); }}>Corrigir o bloco</Botao>
              : semR
                ? <Botao variante="principal" onClick={() => irPara('primeiro-uso')}>Preparar o R</Botao>
                : <Botao variante="principal" onClick={() => { fecharPdf(); gerarPdf(); }}>Tentar de novo</Botao>)}
          </div>
        </div>
      </div>
    </div>
  );
}
