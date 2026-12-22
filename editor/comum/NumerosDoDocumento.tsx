import { Cartao } from './Cartao';

/** Números grandes no topo do painel. */
export function NumerosDoDocumento({ itens }: { itens: { numero: number; texto: string; ruim?: boolean }[] }) {
  return (
    <Cartao className="rd-numeros-documento">
      {itens.map((x, i) => <div key={i}><strong className={x.ruim ? 'rd-ruim' : undefined}>{x.numero}</strong>{x.texto}</div>)}
    </Cartao>
  );
}
