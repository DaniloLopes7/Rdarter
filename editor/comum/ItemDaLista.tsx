import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

interface Props extends Omit<ComponentPropsWithRef<'button'>, 'children'> {
  icone: NomeDeIcone;
  texto: ReactNode;
  tipo?: 'navegacao' | 'elemento' | 'estrutura' | 'voltar';
  atual?: boolean;
  codigo?: boolean;
  erro?: boolean;
  /** Fica com o fundo de "mouse em cima", por exemplo enquanto o menu do item está aberto. */
  aceso?: boolean;
  /** Fica à direita, por exemplo o ícone de erro. */
  fim?: ReactNode;
}

const TAMANHOS = { navegacao: 19, elemento: 18, estrutura: 17, voltar: 18 };

export function ItemDaLista({ icone, texto, tipo = 'elemento', atual, codigo, erro, aceso, fim, className, ...resto }: Props) {
  return (
    <button type="button" {...resto} aria-current={atual ? 'page' : undefined} className={classes('rd-item', `rd-item--${tipo}`, codigo && 'rd-item--codigo', erro && 'rd-item--erro', aceso && 'rd-item--aceso', className)}>
      <Icone nome={icone} tamanho={TAMANHOS[tipo]} />
      <span className="rd-corta" style={fim ? { flex: 1 } : undefined}>{texto}</span>
      {fim}
    </button>
  );
}
