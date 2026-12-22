import type { CSSProperties } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

interface Props {
  nome: string;
  icone: NomeDeIcone;
  minimo: number;
  maximo: number;
  passo?: number;
  valor: number;
  /** Texto no topo, quando não é só o número: "20 mm", "1,45". */
  texto?: string;
  rotulo?: string;
  /** Cresce com a linha da grade, em vez de ficar em 150 px. */
  esticado?: boolean;
  style?: CSSProperties;
  aoMudar: (valor: number) => void;
}

export function Deslizante({ nome, icone, minimo, maximo, passo = 1, valor, texto, rotulo, esticado, style, aoMudar }: Props) {
  const parte = Math.min(1, Math.max(0, (valor - minimo) / (maximo - minimo)));
  return (
    <div className={classes('rd-deslizante', esticado && 'rd-deslizante--esticado')} style={style}>
      <div className="rd-deslizante__trilho" title="Arraste para ajustar">
        <div className="rd-deslizante__nivel" style={{ height: `${27 + parte * 73}%` }} />
        <span className="rd-deslizante__valor">{texto ?? String(valor).replace('.', ',')}</span>
        <span className="rd-deslizante__icone"><Icone nome={icone} tamanho={23} /></span>
        <input type="range" aria-label={rotulo ?? nome} aria-valuetext={texto} min={minimo} max={maximo} step={passo} value={valor} onChange={e => aoMudar(Number(e.target.value))} />
      </div>
      {nome}
    </div>
  );
}
