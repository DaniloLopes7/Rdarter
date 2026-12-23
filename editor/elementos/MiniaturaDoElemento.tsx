import { useRef } from 'react';
import type { Elemento } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { ElementoIsolado } from '../blocos/ElementoIsolado';
import { BlocoEmMiniatura } from './BlocoEmMiniatura';
import { iconeDoItem } from './icones-de-item';
import { usarVisivel } from './usarVisivel';

/** Só desenha quando o cartão aparece na tela. */
export function MiniaturaDoElemento({ elemento: e }: { elemento: Elemento }) {
  const caixa = useRef<HTMLDivElement>(null), visivel = usarVisivel(caixa);
  return (
    // `inert`: a miniatura é uma figura. Um link ou botão do elemento não entra no Tab nem recebe clique.
    <div ref={caixa} className="rd-miniatura rd-pontilhado" inert>
      <div>{visivel && (e.tipo === 'html' ? <ElementoIsolado html={e.html} css={e.css} exemplo={e.exemplo} fontes={e.fontes} /> : e.tipo === 'funcao' ? <span className="rd-miniatura__item"><Icone nome={iconeDoItem(e.icone)} tamanho={52} espessura={1.3} /></span> : <BlocoEmMiniatura bloco={e.bloco} />)}</div>
    </div>
  );
}
