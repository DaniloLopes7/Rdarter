import type { ComponentPropsWithRef } from 'react';

interface Props extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'onChange'> {
  nome: string;
  /** Nome do campo entre chaves, à direita. */
  etiqueta?: string;
  valor: string;
  aoMudar: (valor: string) => void;
}

export function Campo({ nome, etiqueta, valor, aoMudar, ...resto }: Props) {
  return (
    <label className="rd-campo">
      <span className="rd-campo__topo">{nome}{etiqueta && <span className="rd-campo__nome">{etiqueta}</span>}</span>
      <input {...resto} className="rd-entrada" value={valor} onChange={e => aoMudar(e.target.value)} />
    </label>
  );
}
