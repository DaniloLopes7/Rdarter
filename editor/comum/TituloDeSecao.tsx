import type { ComponentPropsWithRef } from 'react';
import { classes } from './classes';

export function TituloDeSecao({ className, ...resto }: ComponentPropsWithRef<'h2'>) {
  return <h2 {...resto} className={classes('rd-titulo-secao', className)} />;
}
