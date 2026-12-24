import { memo, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { estiloDoIsolamento, montarSombra, preencher } from '../../nucleo/elemento';
import { limparHtml } from './limpar';

interface Props {
  html: string;
  css: string;
  campos?: Readonly<Record<string, string>>;
  exemplo?: Readonly<Record<string, string>>;
  fontes?: Readonly<Record<string, string>>;
  /** Estica o elemento até a altura de quem o contém. */
  cheio?: boolean;
  /** O que entra na vaga do código. Fica fora da sombra, e a caixa em volta empresta a cor e a letra. */
  children?: ReactNode;
  /** Depois de cada desenho, com a sombra pronta para medir. Passe sempre a mesma função. */
  aoDesenhar?: (raiz: ShadowRoot) => void;
}

/** Um endereço relativo aponta para o próprio app e recarregaria a janela. O da internet segue: o processo principal abre no navegador. */
function prenderLink(e: Event) {
  const link = e.target instanceof Element && e.target.closest('a, area');
  if (link && !/^\s*(https?|mailto):/i.test(link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? '')) e.preventDefault();
}

/** Único lugar da janela que desenha HTML de elemento: limpo, com os campos escapados e dentro de um shadow root. */
export const ElementoIsolado = memo(function ElementoIsolado({ html, css, campos, exemplo, fontes, cheio, children, aoDesenhar }: Props) {
  const lugar = useRef<HTMLDivElement>(null);
  // Preenche antes de limpar: um campo dentro de um endereço também passa pela limpeza.
  const comCodigo = children !== undefined, limpo = useMemo(() => limparHtml(preencher(html, campos ?? {}, exemplo, fontes, comCodigo)), [html, campos, exemplo, fontes, comCodigo]);
  // Separado da limpeza: ao arrastar uma peça só o CSS muda, muitas vezes por segundo.
  const conteudo = useMemo(() => montarSombra(limpo, css), [limpo, css]);
  useLayoutEffect(() => {
    const el = lugar.current;
    if (!el) return;
    let raiz = el.shadowRoot;
    if (!raiz) {
      raiz = el.attachShadow({ mode: 'open' });
      raiz.addEventListener('click', prenderLink);
      raiz.addEventListener('submit', e => e.preventDefault());
    }
    raiz.innerHTML = conteudo;
    aoDesenhar?.(raiz);
  }, [conteudo, aoDesenhar]);
  const estica = cheio ? '' : undefined;
  return <div ref={el => { if (el) el.style.cssText = estiloDoIsolamento(!!cheio); }} data-cheio={estica}><div ref={lugar} data-cheio={estica}>{comCodigo && <div slot="codigo">{children}</div>}</div></div>;
});
