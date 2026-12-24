import { medidaDoQuadro } from '../../nucleo/quadro';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Botao } from '../comum/Botao';
import { Cartao } from '../comum/Cartao';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { ajustarAltura, mudarMedidaDoQuadro } from '../estado/quadro';
import { usarRascunho } from '../estado/rascunho';

/** Medidas do desenho. No documento, o quadro cresce ou encolhe inteiro até a largura do lugar em que entra. */
export function PainelDoQuadro() {
  const html = usarRascunho(s => s.rascunho.html), css = usarRascunho(s => s.rascunho.css), m = medidaDoQuadro(html, css);
  if (!m) return null;
  return <>
    <TituloDeSecao>Quadro</TituloDeSecao>
    <Cartao className="rd-posicao rd-medidas-do-quadro">
      <CampoNumerico inteiro unidade="em pixels" letra="L" nome="Largura do quadro" minimo={80} maximo={2000} valor={m.largura} aoMudar={largura => mudarMedidaDoQuadro({ largura }, 'largura')} />
      <CampoNumerico inteiro unidade="em pixels" letra="A" nome="Altura mínima do quadro" minimo={0} maximo={4000} valor={m.altura} aoMudar={altura => mudarMedidaDoQuadro({ altura }, 'altura')} />
      <Botao onClick={ajustarAltura}>Ajustar altura</Botao>
    </Cartao>
    <Separador />
  </>;
}
