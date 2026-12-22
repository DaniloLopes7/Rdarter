import type { ComponentPropsWithRef } from 'react';
import { Icone, type NomeDeIcone } from './Icone';
import { classes } from './classes';

interface Props extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'aria-pressed'> {
  icone: NomeDeIcone;
  nome: string;
  /** Passe só quando o botão liga e desliga. */
  ligado?: boolean;
  tamanhoDoIcone?: number;
}

export function BotaoDeIcone({ icone, nome, ligado, tamanhoDoIcone = 18, className, title, ...resto }: Props) {
  return (
    <button type="button" {...resto} aria-label={nome} title={title ?? nome} aria-pressed={ligado} className={classes('rd-botao-icone', ligado && 'rd-botao-icone--ligado', className)}>
      <Icone nome={icone} tamanho={tamanhoDoIcone} />
    </button>
  );
}
