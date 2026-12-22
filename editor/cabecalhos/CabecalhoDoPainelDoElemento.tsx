import { Botao } from '../comum/Botao';
import { salvarElementoEmEdicao } from '../estado/acoes';
import { usarRascunho } from '../estado/rascunho';

export function CabecalhoDoPainelDoElemento() {
  const doDocumento = usarRascunho(s => s.voltarPara === 'montar');
  return (
    <div className="rd-cabecalho rd-cabecalho--painel">
      {doDocumento
        ? <><Botao onClick={() => void salvarElementoEmEdicao()}>Salvar</Botao><Botao variante="principal" onClick={() => void salvarElementoEmEdicao(true)}>Salvar e inserir</Botao></>
        : <Botao variante="principal" onClick={() => void salvarElementoEmEdicao()}>Salvar elemento</Botao>}
    </div>
  );
}
