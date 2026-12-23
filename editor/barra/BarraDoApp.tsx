import { ItemDaLista } from '../comum/ItemDaLista';
import { usarInterface } from '../estado/interface';
import { irPara } from '../estado/navegacao';
import { BarraLateral } from './BarraLateral';
import { Recentes } from './Recentes';

const DESTINOS = [['projetos', 'Projetos', 'projetos'], ['elementos', 'Elementos', 'elemento'], ['configuracoes', 'Configurações', 'configuracoes']] as const;

/** Área do app: Projetos, Elementos e Configurações, e os últimos documentos abertos. */
export function BarraDoApp() {
  const tela = usarInterface(s => s.tela);
  return (
    <BarraLateral>
      <nav aria-label="Principal" className="rd-navegacao">
        {DESTINOS.map(([destino, nome, icone]) => <ItemDaLista key={destino} tipo="navegacao" icone={icone} texto={nome} atual={tela === destino} onClick={() => irPara(destino)} />)}
      </nav>
      <Recentes />
    </BarraLateral>
  );
}
