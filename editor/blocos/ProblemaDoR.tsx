import type { ReactNode } from 'react';
import { Icone } from '../comum/Icone';

interface Props {
  tom: 'erro' | 'aviso';
  /** A mensagem original do R. */
  children: ReactNode;
  /** O que fazer, em letra comum, abaixo da mensagem. */
  ajuda?: ReactNode;
  acao?: { texto: string; aoClicar: () => void };
}

/** Vermelho impede o PDF; âmbar só pede atenção. */
export function ProblemaDoR({ tom, children, ajuda, acao }: Props) {
  return (
    <div role="status" className={`rd-erro-do-r rd-erro-do-r--${tom}`} data-so-no-editor="">
      <Icone nome={tom} tamanho={18} />
      <div className="rd-erro-do-r__texto">
        <span>{children}</span>
        {ajuda && <p>{ajuda}</p>}
        {acao && <button type="button" onClick={acao.aoClicar}>{acao.texto}</button>}
      </div>
    </div>
  );
}
