import { Botao } from '../comum/Botao';
import { salvarElementoEmEdicao } from '../estado/acoes';
import { usarRascunho } from '../estado/rascunho';

export function CabecalhoDoPainelDoElemento() {
  const doDocumento = usarRascunho(s => s.voltarPara === 'montar'), item = usarRascunho(s => s.modo === 'funcao'), paraCodigo = usarRascunho(s => !!s.codigo);
  return (
    <div className="rd-cabecalho rd-cabecalho--painel">
      {doDocumento
        ? <><Botao onClick={() => void salvarElementoEmEdicao()}>Salvar</Botao><Botao variante="principal" onClick={() => void salvarElementoEmEdicao(true)}>{paraCodigo ? 'Salvar e usar' : 'Salvar e inserir'}</Botao></>
        : <Botao variante="principal" onClick={() => void salvarElementoEmEdicao()}>{item ? 'Salvar item' : 'Salvar elemento'}</Botao>}
    </div>
  );
}
