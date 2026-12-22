import type { ReactNode } from 'react';
import { classes } from './classes';

/** Ponto com texto, para o que muda sozinho: Salvo, Salvando… */
export function Situacao({ andamento, className, children }: { andamento?: boolean; className?: string; children: ReactNode }) {
  return <span role="status" className={classes('rd-situacao', andamento && 'rd-situacao--andamento', className)}>{children}</span>;
}
