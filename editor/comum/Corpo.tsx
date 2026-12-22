import type { ComponentPropsWithRef } from 'react';
import { classes } from './classes';

/** Parte da coluna que rola. Cada tipo tem o respiro do protótipo. */
export function Corpo({ tipo, className, ...resto }: ComponentPropsWithRef<'div'> & { tipo: 'lateral' | 'montar' | 'previa' | 'elemento' | 'painel' | 'largo' }) {
  return <div {...resto} className={classes('rd-corpo', `rd-corpo--${tipo}`, className)} />;
}
