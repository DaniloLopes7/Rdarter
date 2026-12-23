import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Icone } from './Icone';
import { classes } from './classes';

interface Props {
  nome: string;
  ligado: boolean;
  aoClicar: (e: MouseEvent<HTMLButtonElement>) => void;
  /** Classe de cor: branco, azul, verde, amarelo ou seletor. */
  cor?: 'branco' | 'azul' | 'verde' | 'amarelo' | 'seletor';
  style?: CSSProperties;
  children: ReactNode;
}

/** Um quadrado da grade `rd-temas`. Serve para o tema de cor e para o tamanho do papel. */
export function LadrilhoDeTema({ nome, ligado, aoClicar, cor, style, children }: Props) {
  return (
    <button type="button" className={classes('rd-tema', cor && `rd-tema--${cor}`)} aria-label={nome} title={nome} aria-pressed={ligado} style={style} onClick={aoClicar}>
      {children}
      {ligado && <span className="rd-tema__marca"><Icone nome="certo" tamanho={13} /></span>}
    </button>
  );
}
