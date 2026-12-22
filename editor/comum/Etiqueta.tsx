import type { ReactNode } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

interface Props {
  tom: 'certo' | 'erro' | 'aviso';
  icone?: NomeDeIcone;
  children: ReactNode;
  /** Com ação, vira o botão do topo do painel. */
  aoClicar?: () => void;
  title?: string;
}

export function Etiqueta({ tom, icone, children, aoClicar, title }: Props) {
  const conteudo = <>{icone && <Icone nome={icone} tamanho={17} />}{children}</>;
  const classe = classes('rd-etiqueta', `rd-etiqueta--${tom}`, aoClicar && 'rd-etiqueta--botao');
  return aoClicar ? <button type="button" className={classe} title={title} onClick={aoClicar}>{conteudo}</button> : <span className={classe} title={title}>{conteudo}</span>;
}
