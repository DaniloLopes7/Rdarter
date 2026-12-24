import { BarraLateral } from '../barra/BarraLateral';
import { CabecalhoDoElemento } from '../cabecalhos/CabecalhoDoElemento';
import { CabecalhoDoPainelDoElemento } from '../cabecalhos/CabecalhoDoPainelDoElemento';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { ItemDaLista } from '../comum/ItemDaLista';
import { Separador } from '../comum/Separador';
import { Alternador } from '../comum/Alternador';
import { AjustesDoRascunho } from '../elementos/AjustesDoRascunho';
import { CodigoDaFuncao } from '../elementos/CodigoDaFuncao';
import { ExemplosDeItem } from '../elementos/ExemplosDeItem';
import { IconeDoRascunho } from '../elementos/IconeDoRascunho';
import { PreviaDoItem } from '../elementos/PreviaDoItem';
import { AparenciaDoElemento } from '../elementos/AparenciaDoElemento';
import { CamposDoElemento } from '../elementos/CamposDoElemento';
import { CodigoDoElemento } from '../elementos/CodigoDoElemento';
import { CoresProprias } from '../elementos/CoresProprias';
import '../elementos/elementos.css';
import { PainelDaPeca } from '../elementos/PainelDaPeca';
import { PainelDoQuadro } from '../elementos/PainelDoQuadro';
import { PecasProntas } from '../elementos/PecasProntas';
import { PreviaAoVivo } from '../elementos/PreviaAoVivo';
import { irPara } from '../estado/navegacao';
import { pecasSelecionadas } from '../estado/quadro';
import { usarRascunho } from '../estado/rascunho';

const MODOS = [{ valor: 'html', rotulo: 'Visual e HTML' }, { valor: 'funcao', rotulo: 'Função em R' }] as const;

export default function CriarElemento() {
  const voltarPara = usarRascunho(s => s.voltarPara), funcao = usarRascunho(s => s.modo === 'funcao'), novo = usarRascunho(s => s.nome === null), comPeca = usarRascunho(s => pecasSelecionadas(s).length > 0);
  return <>
    <BarraLateral>
      <ItemDaLista tipo="voltar" icone="voltar" texto={voltarPara === 'montar' ? 'Documento' : 'Elementos'} onClick={() => irPara(voltarPara)} />
      {funcao ? <ExemplosDeItem /> : <PecasProntas />}
    </BarraLateral>
    <Coluna aria-label={funcao ? 'Item' : 'Elemento'}>
      <CabecalhoDoElemento />
      <Corpo tipo="elemento">
        {novo && <Alternador className="rd-modo-de-criar" rotulo="Como criar" valor={funcao ? 'funcao' : 'html'} opcoes={MODOS} aoMudar={modo => usarRascunho.setState({ modo })} />}
        {funcao ? <><PreviaDoItem /><CodigoDaFuncao /></> : <><PreviaAoVivo /><CodigoDoElemento /></>}
      </Corpo>
    </Coluna>
    <Coluna aria-label="Aparência">
      <CabecalhoDoPainelDoElemento />
      <Corpo tipo="painel">{funcao ? <><AjustesDoRascunho /><Separador /><IconeDoRascunho /></> : comPeca ? <PainelDaPeca /> : <><PainelDoQuadro /><AparenciaDoElemento /><CamposDoElemento /><Separador /><CoresProprias /></>}</Corpo>
    </Coluna>
  </>;
}
