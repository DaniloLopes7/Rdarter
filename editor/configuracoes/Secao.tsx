import { useId, type ReactNode } from 'react';
import { Cartao } from '../comum/Cartao';
import { classes } from '../comum/classes';

export function Secao({ titulo, texto, className, children }: { titulo: string; texto: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="rd-ajustes" aria-labelledby={id}>
      <div><h2 id={id} className="rd-titulo-secao">{titulo}</h2><p>{texto}</p></div>
      <Cartao className={classes('rd-ajustes__cartao', className)}>{children}</Cartao>
    </section>
  );
}
