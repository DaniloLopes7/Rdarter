import type { ComponentPropsWithRef } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

export interface PropsDoBotao extends Omit<ComponentPropsWithRef<'button'>, 'disabled'> {
  variante?: 'principal' | 'apaga' | 'texto';
  grande?: boolean;
  /** Só com ícone. Exige `aria-label`; o `title` recebe o mesmo texto quando falta. */
  quadrado?: boolean;
  icone?: NomeDeIcone;
  tamanhoDoIcone?: number;
  /** Continua focável, para a dica explicar o motivo, mas não executa a ação. */
  indisponivel?: boolean;
}

export function Botao({ variante, grande, quadrado, icone, tamanhoDoIcone, indisponivel, className, children, onClick, title, ...resto }: PropsDoBotao) {
  return (
    <button
      type="button"
      {...resto}
      title={title ?? (quadrado ? resto['aria-label'] : undefined)}
      className={classes('rd-botao', variante && `rd-botao--${variante}`, grande && 'rd-botao--grande', quadrado && 'rd-botao--quadrado', className)}
      aria-disabled={indisponivel || undefined}
      onClick={indisponivel ? undefined : onClick}
    >
      {icone && <Icone nome={icone} tamanho={tamanhoDoIcone ?? (quadrado ? 19 : icone === 'mais' ? 17 : 18)} />}
      {children}
    </button>
  );
}
