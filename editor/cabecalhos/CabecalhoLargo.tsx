import type { ReactNode } from 'react';

/** Projetos, Elementos e Configurações: título da tela e, à direita, as ações. */
export function CabecalhoLargo({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return <div className="rd-cabecalho rd-cabecalho--largo"><h1>{titulo}</h1>{children}</div>;
}
