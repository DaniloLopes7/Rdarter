import { useMemo } from 'react';
import { CAMPO_DO_CODIGO } from '../../nucleo/dados-do-campo';
import { camposDoHtml, lerPropriedade, mudarPropriedades } from '../../nucleo/elemento';
import { modeloDaPeca } from '../../nucleo/pecas';
import { alturaDaPeca, marcaDaPeca, mudarMarca, porTextoNaPeca, SEM_EXECUTAR, textoDaPeca, virarCampo, type Alinhamento } from '../../nucleo/quadro';
import { CampoLongo } from '../campos/CampoLongo';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Cartao } from '../comum/Cartao';
import { Chave } from '../comum/Chave';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { Icone } from '../comum/Icone';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { alinharSelecao, alturaAutomatica, duplicarSelecao, excluirPecas, mudarMedidaDaPeca, mudarPecas, paraCamadaDoQuadro, pecasSelecionadas, usarQuadro } from '../estado/quadro';
import { usarRascunho } from '../estado/rascunho';
import '../livre/livre.css';
import { AparenciaDoElemento } from './AparenciaDoElemento';
import { CamposDoRascunho } from './CamposDoRascunho';
import { CoresProprias } from './CoresProprias';
import { nomeDaPeca } from './PecasNaPrevia';

const ALINHAR: readonly (readonly [Alinhamento, string])[] = [['esquerda', 'Alinhar à esquerda'], ['centro', 'Centralizar na horizontal'], ['direita', 'Alinhar à direita'], ['topo', 'Alinhar ao topo'], ['meio', 'Centralizar na vertical'], ['base', 'Alinhar à base']];
/** Nome, marca no HTML e se a marca desliga a opção. */
const DA_TABELA = [['Cabeçalho', 'data-sem-cabecalho', true], ['Linha de total', 'data-total', false], ['Listras', 'data-listras', false]] as const;

/** Conteúdo, lugar e aparência das peças selecionadas na prévia. */
export function PainelDaPeca() {
  const rascunho = usarRascunho(s => s.rascunho), chaves = usarRascunho(s => s.pecas), naTela = usarQuadro(s => s.naTela), { html, css, exemplo } = rascunho;
  const pecas = useMemo(() => pecasSelecionadas({ rascunho, pecas: chaves }), [rascunho, chaves]), p = pecas.length === 1 ? pecas[0]! : null, c = p?.classe ?? '';
  const caixa = p && naTela?.caixas[p.indice], campos = p ? camposDoHtml(p.html) : [], texto = c ? textoDaPeca(html, c) : null, exata = !!c && lerPropriedade(css, 'height', '.' + c) !== null;
  const chave = (nome: string, ligada: boolean, aoMudar: (sim: boolean) => void) => <div key={nome} className="rd-posicao__linha"><span>{nome}</span><Chave tamanho="media" rotulo={nome} ligada={ligada} aoMudar={aoMudar} /></div>;
  const marca = (nome: string, atributo: string, aoContrario: boolean) => chave(nome, marcaDaPeca(html, c, atributo) !== aoContrario, sim => mudarPecas((d, [classe]) => mudarMarca(d, classe!, atributo, sim !== aoContrario)));
  const comCodigo = campos.includes(CAMPO_DO_CODIGO);
  return <>
    <TituloDeSecao>{p ? nomeDaPeca(p) : `${pecas.length} peças`}</TituloDeSecao>
    <Ferramentas>
      <Ferramenta nome="Frente" icone="frente" aoClicar={() => paraCamadaDoQuadro('frente')} />
      <Ferramenta nome="Trás" icone="tras" aoClicar={() => paraCamadaDoQuadro('tras')} />
      <Ferramenta nome="Duplicar" icone="duplicar" aoClicar={duplicarSelecao} />
      <Ferramenta nome="Excluir" icone="excluir" aoClicar={excluirPecas} />
    </Ferramentas>
    {p && (campos.length > 0 || texto) && <>
      <Separador />
      <TituloDeSecao>Conteúdo</TituloDeSecao>
      <div className="rd-campos">
        {texto && !texto.campo ? <CampoLongo id="conteudo-da-peca" nome="Texto" valor={texto.texto} aoMudar={v => mudarPecas((d, [classe]) => porTextoNaPeca(d, classe!, v), 'texto')} /> : <CamposDoRascunho campos={campos} idDoPrimeiro="conteudo-da-peca" />}
      </div>
      {texto && !comCodigo && chave('Muda a cada uso', !!texto.campo, sim => mudarPecas((d, [classe]) => sim ? virarCampo(d, classe!) : porTextoNaPeca(d, classe!, exemplo[texto.campo ?? ''] ?? '')))}
      {marcaDaPeca(html, c, 'data-tabela') && DA_TABELA.map(([nome, atributo, aoContrario]) => marca(nome, atributo, aoContrario))}
      {comCodigo && marca('Executar no documento', SEM_EXECUTAR, true)}
    </>}
    <Separador />
    <TituloDeSecao>Posição e tamanho</TituloDeSecao>
    <Cartao className="rd-posicao">
      {caixa && <div className="rd-numeros">
        <CampoNumerico inteiro unidade="em pixels" letra="X" nome="Distância da esquerda" valor={Math.round(caixa.x)} aoMudar={x => mudarMedidaDaPeca({ x }, 'x')} />
        <CampoNumerico inteiro unidade="em pixels" letra="Y" nome="Distância do topo" valor={Math.round(caixa.y)} aoMudar={y => mudarMedidaDaPeca({ y }, 'y')} />
        <CampoNumerico inteiro unidade="em pixels" letra="L" nome="Largura" minimo={1} valor={Math.round(caixa.largura)} aoMudar={largura => mudarMedidaDaPeca({ largura }, 'largura')} />
        <CampoNumerico inteiro unidade="em pixels" letra="A" nome="Altura" minimo={1} valor={Math.round(caixa.altura)} aoMudar={altura => mudarMedidaDaPeca({ altura }, 'altura')} />
      </div>}
      <div className="rd-posicao__alinhar rd-posicao__alinhar--pecas" role="group" aria-label="Alinhar">
        {ALINHAR.map(([como, nome]) => <button key={como} type="button" aria-label={p ? `${nome} no quadro` : nome} title={p ? `${nome} no quadro` : nome} onClick={() => alinharSelecao(como)}><Icone nome={`bloco-${como}`} tamanho={18} /></button>)}
      </div>
      {c && !exata && modeloDaPeca(c)?.classe !== 'divisoria' && chave('Altura automática', alturaDaPeca(css, c) === null, alturaAutomatica)}
    </Cartao>
    {p && <>
      <Separador />
      <AparenciaDoElemento titulo="Cores da peça" tamanhoDaLetra={{ valor: parseFloat(lerPropriedade(css, 'font-size', '.' + c) ?? '') || 16, aoMudar: n => mudarPecas((d, [classe]) => ({ ...d, css: mudarPropriedades(d.css, { 'font-size': `${n}px` }, '.' + classe) }), 'letra') }} />
      <Separador />
      <CoresProprias />
    </>}
  </>;
}
