import type { ComponentPropsWithRef } from 'react';
import { classes } from './classes';

/** `larga` junta a área de trabalho e o painel: Projetos, Elementos e Configurações. */
export function Coluna({ larga, className, ...resto }: ComponentPropsWithRef<'section'> & { larga?: boolean }) {
  return <section {...resto} className={classes('rd-coluna', larga && 'rd-coluna--larga', className)} />;
}
