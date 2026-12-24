import { useEffect } from 'react';
import { BarraDeMontar } from '../barra/BarraDeMontar';
import { CabecalhoDoDocumento } from '../cabecalhos/CabecalhoDoDocumento';
import { CabecalhoDoPainel } from '../cabecalhos/CabecalhoDoPainel';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { selecionar } from '../estado/interface';
import { medirAoFundo } from '../folhas/medir-ao-fundo';
import { AreaDeArraste } from '../pagina/AreaDeArraste';
import { FaixaSemRodar } from '../pagina/FaixaSemRodar';
import { Folhas } from '../pagina/Folhas';
import { Painel } from '../painel/Painel';

/** Não lê o documento: só as folhas e o painel redesenham durante a digitação. */
export default function Montar() {
  useEffect(() => medirAoFundo(), []);
  return (
    <AreaDeArraste>
      <BarraDeMontar />
      <Coluna aria-label="Documento">
        <CabecalhoDoDocumento tela="montar" />
        <Corpo tipo="montar" onClick={e => { if (e.target === e.currentTarget) selecionar([]); }}>
          <FaixaSemRodar />
          <Folhas />
        </Corpo>
      </Coluna>
      <Coluna aria-label="Propriedades">
        <CabecalhoDoPainel />
        <Corpo tipo="painel"><Painel /></Corpo>
      </Coluna>
    </AreaDeArraste>
  );
}
