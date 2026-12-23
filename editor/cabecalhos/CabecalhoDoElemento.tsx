import { Botao } from '../comum/Botao';
import { Situacao } from '../comum/Situacao';
import { desfazerRascunho, mudarRascunho, refazerRascunho, usarRascunho } from '../estado/rascunho';

/** Coluna do meio de Criar elemento. */
export function CabecalhoDoElemento() {
  const rotulo = usarRascunho(s => s.rascunho.rotulo), sujo = usarRascunho(s => s.sujo), novo = usarRascunho(s => s.nome === null), nome = usarRascunho(s => s.modo === 'funcao') ? 'Nome do item' : 'Nome do elemento';
  const temPassado = usarRascunho(s => s.passado.length > 0), temFuturo = usarRascunho(s => s.futuro.length > 0);
  return (
    <div className="rd-cabecalho">
      <div className="rd-cabecalho__nome">
        <input className="rd-nome rd-nome--elemento" aria-label={nome} placeholder={nome} value={rotulo} onChange={e => mudarRascunho({ rotulo: e.target.value }, 'rotulo')} />
        <Situacao andamento={sujo}>{sujo ? 'Não salvo' : novo ? 'Rascunho' : 'Salvo'}</Situacao>
      </div>
      <Botao quadrado icone="desfazer" aria-label="Desfazer" indisponivel={!temPassado} onClick={desfazerRascunho} />
      <Botao quadrado icone="refazer" aria-label="Refazer" indisponivel={!temFuturo} onClick={refazerRascunho} />
    </div>
  );
}
