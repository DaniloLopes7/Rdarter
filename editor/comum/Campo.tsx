import type { ComponentPropsWithRef } from 'react';

interface Props extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'onChange'> {
  nome: string;
  /** Nome do campo entre chaves, à direita. */
  etiqueta?: string;
  valor: string;
  aoMudar: (valor: string) => void;
  /** Cresce com o texto. Enter não quebra a linha. */
  longo?: boolean;
}

export function Campo({ nome, etiqueta, valor, aoMudar, longo, ...resto }: Props) {
  return (
    <label className="rd-campo">
      <span className="rd-campo__topo">{nome}{etiqueta && <span className="rd-campo__nome">{etiqueta}</span>}</span>
      {longo ? <textarea id={resto.id} data-desfazer-do-app="" className="rd-entrada rd-entrada--longa" rows={1} value={valor} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }} onChange={e => aoMudar(e.target.value.replace(/\n/g, ' '))} />
        : <input {...resto} className="rd-entrada" value={valor} onChange={e => aoMudar(e.target.value)} />}
    </label>
  );
}
