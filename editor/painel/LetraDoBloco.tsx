import { Cartao } from '../comum/Cartao';

interface Props<T extends string> { letra: string; fonte: string; rotulo: string; valor: T; opcoes: readonly { valor: T; rotulo: string }[]; aoMudar: (valor: T) => void }

/** Cartão grande do painel, com uma letra de amostra e a escolha principal do bloco. */
export function LetraDoBloco<T extends string>({ letra, fonte, rotulo, valor, opcoes, aoMudar }: Props<T>) {
  return (
    <Cartao className="rd-letra-do-bloco">
      <span aria-hidden="true" style={{ fontFamily: fonte }}>{letra}</span>
      <label><span>{rotulo}</span><select value={valor} onChange={e => aoMudar(e.target.value as T)}>{opcoes.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}</select></label>
    </Cartao>
  );
}
