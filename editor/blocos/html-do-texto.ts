import purificar from 'dompurify';

const REGRAS = {
  ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'a', 'ul', 'ol', 'li', 'sub', 'sup', 'code'],
  ALLOWED_ATTR: ['href', 'start'], ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
};
/** Tira do HTML do projeto tudo o que a seção 5.5 não aceita. Passe por aqui antes de pôr no DOM. */
export const limparTexto = (html: string): string => purificar.sanitize(html, REGRAS);

const ler = (html: string) => new DOMParser().parseFromString(html, 'text/html').body;
const ehLista = (n: Node | null) => n?.nodeName === 'UL' || n?.nodeName === 'OL';
/** Onde termina o texto do parágrafo ou do item: antes da lista de dentro, quando há uma. */
function fimDoTexto(bloco: Element): { ultimo: Node | null; antesDe: Node | null } {
  let antesDe: Node | null = null, n = bloco.lastChild;
  while (ehLista(n)) { antesDe = n; n = n!.previousSibling; }
  return { ultimo: n, antesDe };
}
const linhasDe = (corpo: Element) => [...corpo.querySelectorAll('p, li')].filter(x => x.firstElementChild?.nodeName !== 'P');

/**
 * Do TipTap para o arquivo. A linha vazia do fim ganha um `<br>`, senão ela some fora do editor,
 * e o item de lista perde o parágrafo de dentro, que afastaria os itens no PDF.
 */
export function doEditor(html: string): string {
  const corpo = ler(html);
  for (const li of corpo.querySelectorAll('li')) {
    const p = li.firstElementChild;
    if (p?.nodeName === 'P' && [...li.children].filter(x => x.nodeName === 'P').length === 1) p.replaceWith(...p.childNodes);
  }
  for (const linha of linhasDe(corpo)) {
    const { ultimo, antesDe } = fimDoTexto(linha);
    if (!ultimo || ultimo.nodeName === 'BR') linha.insertBefore(corpo.ownerDocument.createElement('br'), antesDe);
  }
  return corpo.innerHTML;
}
/** Do arquivo para o TipTap, que desenha a linha vazia por conta própria. */
export function paraEditor(html: string): string {
  const corpo = ler(limparTexto(html));
  for (const linha of linhasDe(corpo)) {
    const { ultimo } = fimDoTexto(linha);
    if (ultimo?.nodeName === 'BR') linha.removeChild(ultimo);
  }
  return corpo.innerHTML;
}

/** Word e Google Docs marcam lista e negrito de um jeito próprio. O resto da limpeza é do TipTap, que só aceita os formatos dele. */
export function limparColagem(html: string): string {
  const corpo = ler(html);
  for (const b of corpo.querySelectorAll<HTMLElement>('b, strong')) if (/^(normal|400)$/.test(b.style.fontWeight)) b.replaceWith(...b.childNodes);
  let lista: Element | null = null;
  for (const p of corpo.querySelectorAll<HTMLElement>('p[style*="mso-list"]')) {
    const marca = [...p.querySelectorAll<HTMLElement>('span')].find(x => /mso-list:\s*ignore/i.test(x.getAttribute('style') ?? ''));
    const tipo = /^\s*[\da-z]{1,3}[.)]/i.test(marca?.textContent ?? '') ? 'ol' : 'ul';
    marca?.remove();
    if (!lista || lista.localName !== tipo || p.previousElementSibling !== lista) {
      lista = corpo.ownerDocument.createElement(tipo);
      p.before(lista);
    }
    const li = corpo.ownerDocument.createElement('li');
    li.append(...p.childNodes);
    lista.append(li);
    p.remove();
  }
  return corpo.innerHTML;
}

/** Endereço digitado no campo de link. Sem protocolo, vale https; o que não for da internet ou e-mail é recusado. */
export function lerEndereco(digitado: string): string | null {
  const t = digitado.trim();
  if (!t || /\s/.test(t)) return null;
  if (/^(https?:\/\/|mailto:)./i.test(t)) return t;
  if (/^[^@/:]+@[^@/:]+\.[^@/:]+$/.test(t)) return `mailto:${t}`;
  return /^[a-z][a-z\d+.-]*:(?!\d)/i.test(t) || !/^[^./][^/]*\.[^./]/.test(t) ? null : `https://${t}`;
}
