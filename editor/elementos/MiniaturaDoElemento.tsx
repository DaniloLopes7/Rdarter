import { useEffect, useMemo, useRef } from 'react';
import type { Elemento, ElementoDeFuncao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { CAMPO_DO_CODIGO } from '../../nucleo/dados-do-campo';
import { temCodigo } from '../../nucleo/elemento';
import { AmostraDoCodigo } from '../blocos/AmostraDoCodigo';
import { ElementoIsolado } from '../blocos/ElementoIsolado';
import { ResultadoDoItem } from '../blocos/ResultadoDoItem';
import { completarPrevia } from '../estado/previas';
import { BlocoEmMiniatura } from './BlocoEmMiniatura';
import { iconeDoItem } from './icones-de-item';
import { usarVisivel } from './usarVisivel';

/** O desenho do último teste. Sem ele, o ícone que a pessoa escolheu, até a biblioteca desenhar. */
function DesenhoDaFuncao({ elemento: e }: { elemento: ElementoDeFuncao }) {
  const { previa } = e, resultado = useMemo(() => previa && { status: 'ok' as const, saida: [], avisos: [], erros: [], ...previa }, [previa]);
  useEffect(() => completarPrevia(e), [e]);
  if (!resultado) return <span className="rd-miniatura__item"><Icone nome={iconeDoItem(e.icone)} tamanho={52} espessura={1.3} /></span>;
  return <ResultadoDoItem rotulo={e.rotulo} resultado={resultado} cheio={!resultado.partes.length} className="rd-miniatura__feito" />;
}

/** Só desenha quando o cartão aparece na tela. */
export function MiniaturaDoElemento({ elemento: e }: { elemento: Elemento }) {
  const caixa = useRef<HTMLDivElement>(null), visivel = usarVisivel(caixa);
  return (
    // `inert`: a miniatura é uma figura. Um link ou botão do elemento não entra no Tab nem recebe clique.
    <div ref={caixa} className="rd-miniatura rd-pontilhado" inert>
      <div>{visivel && (e.tipo === 'html' ? <ElementoIsolado html={e.html} css={e.css} exemplo={e.exemplo} fontes={e.fontes}>{temCodigo(e.html) ? <AmostraDoCodigo codigo={e.exemplo[CAMPO_DO_CODIGO] ?? ''} /> : undefined}</ElementoIsolado> : e.tipo === 'funcao' ? <DesenhoDaFuncao elemento={e} /> : <BlocoEmMiniatura bloco={e.bloco} />)}</div>
    </div>
  );
}
