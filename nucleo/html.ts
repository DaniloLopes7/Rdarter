/** Leitura de HTML sem navegador: o bastante para achar as peças de um elemento e mexer nelas sem reescrever o resto. */
export interface No {
  etiqueta: string;
  /** Começo da etiqueta, fim dela, começo do fechamento e fim de tudo. */
  de: number; abre: number; fecha: number; ate: number;
  filhos: No[];
}
const ETIQUETA = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][^\s/>]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const SEM_FIM = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** O navegador fecha estas sozinho quando vem outra igual. */
const IRMAS = new Set(['li', 'tr', 'td', 'th', 'p', 'dt', 'dd', 'option']);

export function lerArvore(html: string): No[] {
  const raiz: No = { etiqueta: '', de: 0, abre: 0, fecha: html.length, ate: html.length, filhos: [] }, pilha = [raiz];
  const fechar = (ate: number, em: number, fim: number) => {
    while (pilha.length > ate + 1) Object.assign(pilha.pop()!, { fecha: em, ate: em });
    if (ate) Object.assign(pilha.pop()!, { fecha: em, ate: fim });
  };
  for (const m of html.matchAll(ETIQUETA)) {
    if (!m[2]) continue;
    const etiqueta = m[2].toLowerCase(), de = m.index, fim = de + m[0].length;
    if (m[1]) {
      const n = pilha.findLastIndex((x) => x.etiqueta === etiqueta);
      if (n > 0) fechar(n, de, fim);
      continue;
    }
    if (IRMAS.has(etiqueta) && pilha.at(-1)!.etiqueta === etiqueta) Object.assign(pilha.pop()!, { fecha: de, ate: de });
    const no: No = { etiqueta, de, abre: fim, fecha: fim, ate: fim, filhos: [] };
    pilha.at(-1)!.filhos.push(no);
    const desenho = pilha.some((x) => x.etiqueta === 'svg') || etiqueta === 'svg';
    if (!SEM_FIM.has(etiqueta) && !(desenho && m[3]!.endsWith('/'))) pilha.push(no);
  }
  while (pilha.length > 1) Object.assign(pilha.pop()!, { fecha: html.length, ate: html.length });
  return raiz.filhos;
}
export function* todosOsNos(nos: readonly No[]): Generator<No> {
  for (const n of nos) { yield n; yield* todosOsNos(n.filhos); }
}
const atributoNa = (nome: string) => new RegExp(`(\\s)(${nome.replace(/[^\w-]/g, '')})(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?(?=[\\s/>])`, 'i');
/** `''` quando o atributo existe sem valor; `null` quando não existe. */
export function lerAtributo(html: string, no: No, nome: string): string | null {
  const m = atributoNa(nome).exec(semTextos(html.slice(no.de, no.abre), nome));
  return m && (m[3] ?? m[4] ?? m[5] ?? '');
}
/** Um valor como `title="a data-x b"` não pode passar por atributo. Troca o miolo dos outros valores por pontos, sem mudar o tamanho. */
function semTextos(etiqueta: string, nome: string) {
  return etiqueta.replace(/([^\s"'=/>]+)(\s*=\s*)("[^"]*"|'[^']*')/g, (t, chave: string, igual: string, valor: string) =>
    chave.toLowerCase() === nome.toLowerCase() ? t : chave + igual + valor[0] + '.'.repeat(valor.length - 2) + valor[0]);
}
/** Muda só a etiqueta do nó. `null` tira o atributo, e `''` escreve só o nome. */
export function porAtributo(html: string, no: No, nome: string, valor: string | null): string {
  const antes = html.slice(no.de, no.abre), m = atributoNa(nome).exec(semTextos(antes, nome));
  const novo = valor === null ? '' : ' ' + nome + (valor ? '="' + valor + '"' : '');
  const fim = /\s*\/?>$/.exec(antes)!.index;
  const etiqueta = m ? antes.slice(0, m.index) + novo + antes.slice(m.index + m[0].length) : antes.slice(0, fim) + novo + antes.slice(fim);
  return html.slice(0, no.de) + etiqueta + html.slice(no.abre);
}
export const classesDe = (html: string, no: No) => (lerAtributo(html, no, 'class') ?? '').split(/\s+/).filter(Boolean);
