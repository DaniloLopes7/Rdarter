import { TituloDeSecao } from '../comum/TituloDeSecao';
import { VARIAVEIS_DE_EXEMPLO, valoresDoRascunho } from '../estado/experimento';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';
import { AjustesDoItem } from '../painel/AjustesDoItem';
import '../painel/painel.css';

export function AjustesDoRascunho() {
  const rascunho = usarRascunho(s => s.rascunho);
  return <>
    <TituloDeSecao>Ajustes</TituloDeSecao>
    <p className="rd-campos__nota">Para experimentar aqui. No documento, cada uso tem os seus.</p>
    <AjustesDoItem doRascunho r={rascunho.r} valores={valoresDoRascunho(rascunho)} variaveis={VARIAVEIS_DE_EXEMPLO} aoMudar={(nome, valor) => mudarRascunho(r => ({ valores: { ...r.valores, [nome]: valor } }), `valor:${nome}`)} />
  </>;
}
