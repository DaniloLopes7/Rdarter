import { BarraLateral } from '../barra/BarraLateral';
import { CabecalhoDoElemento } from '../cabecalhos/CabecalhoDoElemento';
import { CabecalhoDoPainelDoElemento } from '../cabecalhos/CabecalhoDoPainelDoElemento';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { ItemDaLista } from '../comum/ItemDaLista';
import { Separador } from '../comum/Separador';
import { AparenciaDoElemento } from '../elementos/AparenciaDoElemento';
import { CamposDoElemento } from '../elementos/CamposDoElemento';
import { CodigoDoElemento } from '../elementos/CodigoDoElemento';
import { CoresProprias } from '../elementos/CoresProprias';
import '../elementos/elementos.css';
import { PecasProntas } from '../elementos/PecasProntas';
import { PreviaAoVivo } from '../elementos/PreviaAoVivo';
import { irPara } from '../estado/navegacao';
import { usarRascunho } from '../estado/rascunho';

export default function CriarElemento() {
  const voltarPara = usarRascunho(s => s.voltarPara);
  return <>
    <BarraLateral>
      <ItemDaLista tipo="voltar" icone="voltar" texto={voltarPara === 'montar' ? 'Documento' : 'Elementos'} onClick={() => irPara(voltarPara)} />
      <PecasProntas />
    </BarraLateral>
    <Coluna aria-label="Elemento">
      <CabecalhoDoElemento />
      <Corpo tipo="elemento"><PreviaAoVivo /><CodigoDoElemento /></Corpo>
    </Coluna>
    <Coluna aria-label="Aparência">
      <CabecalhoDoPainelDoElemento />
      <Corpo tipo="painel"><AparenciaDoElemento /><CamposDoElemento /><Separador /><CoresProprias /></Corpo>
    </Coluna>
  </>;
}
