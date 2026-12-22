import type { ReactNode } from 'react';
import { classes } from './classes';

/** Grade de cinco colunas do painel. */
export function Ferramentas({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={classes('rd-ferramentas', className)}>{children}</div>;
}
