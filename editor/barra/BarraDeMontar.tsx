import { Botao } from '../comum/Botao';
import { ItemDaLista } from '../comum/ItemDaLista';
import { importar, novoElemento } from '../estado/acoes';
import { irPara } from '../estado/navegacao';
import { ItensCriados } from './ItensCriados';
import { BarraLateral } from './BarraLateral';
import { MeusElementos } from './MeusElementos';
import { Paleta } from './Paleta';

/** Precisa estar dentro de `AreaDeArraste`: a paleta e os elementos também são arrastados. */
export function BarraDeMontar() {
  return (
    <BarraLateral>
      <ItemDaLista tipo="voltar" icone="voltar" texto="Projetos" onClick={() => irPara('projetos')} />
      <h2 className="rd-titulo-lateral">Paleta</h2>
      <Paleta />
      <h2 className="rd-titulo-lateral">Criados por você</h2>
      <ItensCriados />
      <div className="rd-lateral__topo">
        <h2 className="rd-titulo-lateral">Meus elementos</h2>
        <button type="button" className="rd-ligacao" onClick={() => irPara('elementos')}>Ver todos</button>
      </div>
      <MeusElementos />
      <div className="rd-lateral__acoes">
        <Botao icone="mais" onClick={novoElemento}>Criar elemento</Botao>
        <Botao icone="importar" onClick={() => void importar()}>Importar assets</Botao>
      </div>
    </BarraLateral>
  );
}
