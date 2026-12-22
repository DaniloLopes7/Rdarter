import type { BlocoCodigo, ResultadoDeBloco } from './tipos';
import { escapar } from './elemento';
import { colorirR } from './sintaxe';
import { LOGO_DO_R } from './logo-do-r';

export type TrechoDoCartao = { classe: 'fonte' | 'resultado'; texto: string };
/** Cada saída entra logo abaixo da linha que a gerou. Sem a linha (teste antigo), as saídas ficam no fim. */
export function intercalar(codigo: string, saida: readonly string[], linhas: readonly number[] = []): TrechoDoCartao[] {
  const fonte = codigo.split('\n'), trechos: TrechoDoCartao[] = [];
  let atual: string[] = [];
  const fechar = () => { if (atual.length) trechos.push({ classe: 'fonte', texto: atual.join('\n') }); atual = []; };
  const porLinha = new Map<number, string[]>();
  saida.forEach((texto, i) => {
    const n = Math.min(fonte.length, Math.max(1, linhas[i] ?? fonte.length));
    porLinha.set(n, [...(porLinha.get(n) ?? []), texto]);
  });
  fonte.forEach((linha, i) => {
    atual.push(linha);
    const saidas = porLinha.get(i + 1);
    if (!saidas) return;
    fechar();
    trechos.push({ classe: 'resultado', texto: saidas.join('\n').split('\n').map((l) => '## ' + l).join('\n') });
  });
  fechar();
  return trechos;
}
const colorir = (codigo: string) =>
  codigo.split('\n').map((l) => colorirR(l, true).map((p) => (p.tipo ? `<span class="${p.tipo}">${escapar(p.texto)}</span>` : escapar(p.texto))).join('')).join('\n');
const pre = (t: TrechoDoCartao) => `<pre class="${t.classe}">${t.texto.startsWith('\n') ? '\n' : ''}${t.classe === 'fonte' ? colorir(t.texto) : escapar(t.texto)}</pre>`;
export const barraDoCartao = (b: BlocoCodigo) =>
  `<div class="barra"><img src="${LOGO_DO_R}" alt="">${b.titulo ? `<span>${escapar(b.titulo)}</span>` : ''}</div>`;
/** Marcas que o R escreve no PDF e que a Prévia escreve igual: quem monta o cartão é sempre `montarCartoes`. */
export const marcasDoCartao = (b: BlocoCodigo, r?: ResultadoDeBloco) =>
  (b.mostrarCodigo === false || !b.r.trim() ? '' : `<pre class="fonte cartao">${b.r.startsWith('\n') ? '\n' : ''}${escapar(b.r)}</pre>`) +
  (r && b.executar !== false && b.mostrarResultado !== false
    ? r.saida.map((t, i) => `<pre class="resultado" data-linha="${r.linhas?.[i] ?? 0}">${t.startsWith('\n') ? '\n' : ''}${escapar(t)}</pre>`).join('')
    : '');
const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#38': '&', '#60': '<', '#62': '>', '#96': '`', '#9': '\t', '#34': '"' };
const ler = (html: string) => html.replace(/^\n/, '').replace(/&(\w+|#\d+);/g, (t, k: string) => ENTIDADES[k] ?? t);
const RESULTADO = /<pre class="resultado" data-linha="(\d+)">([^<]*)<\/pre>/g;
export function montarCartoes(html: string): string {
  return html.replace(
    /(?:<pre class="fonte cartao">([^<]*)<\/pre>\s*)?((?:<pre class="resultado" data-linha="\d+">[^<]*<\/pre>\s*)*)/g,
    (tudo, fonte: string | undefined, resultados: string) => {
      if (!tudo) return tudo;
      const saidas = [...resultados.matchAll(RESULTADO)].map((m) => ({ linha: Number(m[1]), texto: ler(m[2]!) }));
      const trechos = fonte === undefined
        ? saidas.map((s) => ({ classe: 'resultado' as const, texto: s.texto.split('\n').map((l) => '## ' + l).join('\n') }))
        : intercalar(ler(fonte), saidas.map((s) => s.texto), saidas.map((s) => s.linha || Infinity));
      return `<div class="linhas">${trechos.map(pre).join('')}</div>`;
    },
  );
}
