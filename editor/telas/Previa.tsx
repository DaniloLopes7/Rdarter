import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AvisoDeCorte } from '../../nucleo/livre';
import { BarraLateral } from '../barra/BarraLateral';
import { CabecalhoDoDocumento } from '../cabecalhos/CabecalhoDoDocumento';
import { CabecalhoDoPainel } from '../cabecalhos/CabecalhoDoPainel';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { Detalhes } from '../comum/Detalhes';
import { Faixa } from '../comum/Faixa';
import { ItemDaLista } from '../comum/ItemDaLista';
import { Situacao } from '../comum/Situacao';
import { usarDocumento } from '../estado/documento';
import { usarInterface } from '../estado/interface';
import { irPara, mostrarBloco, rolarAte, testarTudo } from '../estado/navegacao';
import { usarCortes, usarErros, usarSemTeste } from '../estado/problemas';
import { alturaEmPx, larguraEmPx } from '../folhas/documento-em-sombra';
import { FolhaDoPdf } from '../previa/FolhaDoPdf';
import { PainelDaPagina } from '../previa/PainelDaPagina';
import { usarPdfDaPrevia } from '../previa/usarPdfDaPrevia';
import './previa.css';

/** Maior largura da folha com o zoom em 100%, e largura da miniatura. Em coluna estreita, 100% é o que cabe nela. */
const LARGURA_DA_FOLHA = 620, LARGURA_DA_MINIATURA = 150;

export const textoDosErros = (n: number) => n === 1 ? '1 bloco com erro impede a geração do PDF.' : `${n} blocos com erro impedem a geração do PDF.`;
export const textoDosSemTeste = (n: number) => `Falta testar ${n === 1 ? '1 bloco' : `${n} blocos`}. A prévia pode mostrar resultados antigos.`;
/** `numeroCerto`: a página do documento é também a do PDF, porque nenhuma página em fluxo antes dela se dividiu. */
export function textoDosCortes(cortes: readonly AvisoDeCorte[], numeroCerto = true): string {
  const c = cortes[0];
  if (cortes.length !== 1 || !c) return `${cortes.length} blocos não cabem na moldura ou na página e vão sair cortados.`;
  return `${numeroCerto ? `Na página ${c.pagina}, um` : 'Um'} bloco ${c.tipo === 'nao-cabe' ? 'não cabe na moldura' : 'passa da área da página'} e vai sair cortado.`;
}

export default function Previa() {
  const projeto = usarDocumento(s => s.projeto), zoom = usarInterface(s => s.zoomDaPrevia), erros = usarErros(), cortes = usarCortes(), semTeste = usarSemTeste();
  const { pdf, atualizando, falha, altos, resultadosAntigos, tentarDeNovo } = usarPdfDaPrevia();
  const regua = useRef<HTMLDivElement>(null), [cabe, setCabe] = useState(LARGURA_DA_FOLHA);
  useLayoutEffect(() => {
    const el = regua.current;
    if (!el) return;
    const medir = () => setCabe(Math.min(LARGURA_DA_FOLHA, el.clientWidth)), observador = new ResizeObserver(medir);
    medir();
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  // Enquanto o próximo PDF não chega, valem as medidas do que está na tela.
  const largura = pdf?.largura ?? (projeto ? larguraEmPx(projeto.pagina) : 1), altura = pdf?.altura ?? (projeto ? alturaEmPx(projeto.pagina) : 1);
  const escala = Math.min(1, cabe / largura) * zoom, paginas = Array.from({ length: pdf?.paginas ?? projeto?.secoes.length ?? 0 }, (_, i) => i + 1);
  const numeroCerto = !!projeto && (pdf?.paginas === projeto.secoes.length || projeto.secoes.slice(0, (cortes[0]?.pagina ?? 1) - 1).every(s => s.modo === 'livre'));
  useLayoutEffect(() => { usarInterface.setState({ porcentagemDaPrevia: Math.round(escala * 100) }); }, [escala]);
  useEffect(() => () => usarInterface.setState({ porcentagemDaPrevia: null }), []);
  return <>
    <BarraLateral>
      <ItemDaLista tipo="voltar" icone="voltar" texto="Projetos" onClick={() => irPara('projetos')} />
      <h2 className="rd-titulo-lateral rd-previa__titulo">Páginas{pdf && atualizando && <Situacao andamento>Atualizando…</Situacao>}</h2>
      {paginas.map(n => (
        <button key={n} type="button" className="rd-previa__miniatura" onClick={() => rolarAte(`folha-${n}`)}>
          <FolhaDoPdf pdf={pdf} numero={n} largura={LARGURA_DA_MINIATURA} altura={LARGURA_DA_MINIATURA * altura / largura} />
          <span>Página {n}</span>
        </button>
      ))}
    </BarraLateral>
    <Coluna aria-label="Prévia">
      <CabecalhoDoDocumento tela="previa" />
      <Corpo tipo="previa" className="rd-previa" aria-busy={atualizando} tabIndex={0} aria-label="Páginas do PDF">
        <div ref={regua} />
        {erros.length > 0 && <Faixa tom="erro" botao="Corrigir" aoClicar={() => mostrarBloco(erros[0]!)}>{textoDosErros(erros.length)}</Faixa>}
        {semTeste.length > 0 && <Faixa tom="aviso" botao="Testar" aoClicar={testarTudo}>{textoDosSemTeste(semTeste.length)}</Faixa>}
        {!semTeste.length && resultadosAntigos && <Faixa tom="aviso">A prévia ainda mostra os resultados anteriores.</Faixa>}
        {cortes.length > 0 && <Faixa tom="aviso" botao="Ver o bloco" aoClicar={() => mostrarBloco(cortes[0]!.bloco)}>{textoDosCortes(cortes, numeroCerto)}</Faixa>}
        {altos.length > 0 && <Faixa tom="aviso" botao="Ver o bloco" aoClicar={() => mostrarBloco(altos[0]!)}>{altos.length === 1 ? 'Um bloco é mais alto que a página e vai sair partido.' : `${altos.length} blocos são mais altos que a página e vão sair partidos.`}</Faixa>}
        {falha && <div className="rd-previa__falha"><Faixa tom="erro" botao="Tentar de novo" aoClicar={tentarDeNovo}>{falha.mensagem}</Faixa><Detalhes partes={[falha.detalhes]} /></div>}
        {paginas.map(n => <FolhaDoPdf key={n} id={`folha-${n}`} nome={`Página ${n} de ${paginas.length}`} pdf={pdf} numero={n} largura={Math.round(largura * escala)} altura={Math.round(altura * escala)} />)}
        {!pdf && atualizando && <p className="rd-previa__espera" role="status">Montando as páginas…</p>}
      </Corpo>
    </Coluna>
    <Coluna aria-label="Página"><CabecalhoDoPainel /><Corpo tipo="painel">{projeto && <PainelDaPagina pagina={projeto.pagina} />}</Corpo></Coluna>
  </>;
}
