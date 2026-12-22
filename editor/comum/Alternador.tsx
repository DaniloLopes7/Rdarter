import { classes } from './classes';

interface Props<T extends string> {
  /** Nome do grupo, lido em voz alta. */
  rotulo: string;
  valor: T;
  opcoes: readonly { valor: T; rotulo: string }[];
  aoMudar: (valor: T) => void;
  pequeno?: boolean;
  /** Ocupa a largura toda, com opções iguais. */
  esticado?: boolean;
  className?: string;
}

export function Alternador<T extends string>({ rotulo, valor, opcoes, aoMudar, pequeno, esticado, className }: Props<T>) {
  return (
    <div role="group" aria-label={rotulo} className={classes('rd-alternador', pequeno && 'rd-alternador--pequeno', esticado && 'rd-alternador--esticado', className)}>
      {opcoes.map(o => (
        <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => { if (o.valor !== valor) aoMudar(o.valor); }}>{o.rotulo}</button>
      ))}
    </div>
  );
}
