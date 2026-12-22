import type { ComponentPropsWithRef } from 'react';
import { classes } from './classes';

export function Cartao({ clicavel, className, ...resto }: ComponentPropsWithRef<'div'> & { clicavel?: boolean }) {
  return <div {...resto} className={classes('rd-cartao', clicavel && 'rd-cartao--clicavel', className)} />;
}
