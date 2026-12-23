import { memo, useLayoutEffect, useMemo, useRef } from 'react';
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
}

/** Um endereço relativo aponta para o próprio app e recarregaria a janela. O da internet segue: o processo principal abre no navegador. */
function prenderLink(e: Event) {
  const link = e.target instanceof Element && e.target.closest('a, area');
  if (link && !/^\s*(https?|mailto):/i.test(link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? '')) e.preventDefault();
}

/** Único lugar da janela que desenha HTML de elemento: limpo, com os campos escapados e dentro de um shadow root. */
export const ElementoIsolado = memo(function ElementoIsolado({ html, css, campos, exemplo, fontes, cheio }: Props) {
  const lugar = useRef<HTMLDivElement>(null);
  // Preenche antes de limpar: um campo dentro de um endereço também passa pela limpeza.
  const conteudo = useMemo(() => montarSombra(limparHtml(preencher(html, campos ?? {}, exemplo, fontes)), css), [html, css, campos, exemplo, fontes]);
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
  }, [conteudo]);
  const estica = cheio ? '' : undefined;
  return <div ref={el => { if (el) el.style.cssText = estiloDoIsolamento(!!cheio); }} data-cheio={estica}><div ref={lugar} data-cheio={estica} /></div>;
});
