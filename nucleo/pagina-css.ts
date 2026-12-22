import type { Pagina, Projeto, Secao } from './tipos';
import { dimensoes } from './geometria';
import { familiaCss } from './fontes';
function textoCss(valor: string) {
  return (
    '"' +
    valor.replace(/["\\<\u0000-\u001f]/g, (c) =>
      c === '"' || c === '\\' ? '\\' + c : '\\' + c.charCodeAt(0).toString(16) + ' ',
    ) +
    '"'
  );
}
type ComFundos = Pick<Projeto, 'secoes'>;
const fundos = (p: ComFundos) => [...new Set(p.secoes.flatMap((s) => s.fundo ?? []))];
/** Cada cor de folha vira uma página com nome no CSS: é o único jeito de pintar também as margens. */
export const classeDoFundo = (p: ComFundos, s: Secao) => (s.fundo ? ' fundo-' + (fundos(p).indexOf(s.fundo) + 1) : '');
export function paginaCss(pagina: Pagina, titulo: string, hoje: string, secoes: Secao[] = []) {
  const { margemVertical: v, margemLateral: l, rodape, cabecalho: topo, primeiraPagina: primeira = 1 } = pagina,
    { largura: w, altura: h } = dimensoes(pagina),
    fonte = "font: 11pt 'Times New Roman', serif; color: #5c626b;";
  const esq = [rodape.titulo && titulo, rodape.data && hoje].filter(Boolean).join(', ');
  const pe = (a: string, b: string) =>
    (esq ? `  @bottom-left { content: ${textoCss(esq)}; ${fonte}${a} }\n` : '') +
    (rodape.numero
      ? `  @bottom-right { content: "Página " counter(page)${primeira > 1 ? '' : ' " de " counter(pages)'}; ${fonte}${b} }\n`
      : '');
  const letraDoTopo = `font: 9pt ${familiaCss(topo?.fonte ?? 'Times New Roman')}; color: ${topo?.cor ?? '#5c626b'}; vertical-align: bottom; padding-bottom: ${Math.min(10, v / 2.7).toFixed(1)}mm; white-space: nowrap;`;
  const cabeca = (a: string, b: string) =>
    (topo?.texto ? `  @top-left { content: ${textoCss(topo.texto)}; ${letraDoTopo}${a} }\n` : '') +
    (topo?.numero ? `  @top-right { content: counter(page); ${letraDoTopo}${b} }\n` : '');
  const nas = ` padding-left: ${l}mm;`, nad = ` padding-right: ${l}mm;`;
  const comum = cabeca('', '') + pe('', '');
  // Página livre não tem margem de cima: o cabeçalho cairia sobre o conteúdo.
  const livre = `  margin: 0 0 ${v}mm;\n${pe(nas, nad)}`;
  const inteira = `  margin: 0;\n${['bottom-left', 'bottom-right', ...(topo ? ['top-left', 'top-right'] : [])].map((c) => `  @${c} { content: none }\n`).join('')}`;
  const semTopo = topo ? '  @top-left { content: none }\n  @top-right { content: none }\n' : '';
  const tinta = (cor?: string) => (cor ? `  background: ${cor};\n` : '');
  return (
    (primeira > 1 ? `html { counter-reset: page ${primeira - 1}; }\n` : '') +
    `@page {\n  size: ${w}mm ${h}mm;\n  margin: ${v}mm ${l}mm;\n${tinta(pagina.fundo)}${comum}}\n` +
    `@page livre {\n${livre}${semTopo}}\n` +
    `@page inteira {\n${inteira}}\n` +
    fundos({ secoes }).map((cor, i) => {
      const n = 'fundo-' + (i + 1);
      return (
        `@page ${n} {\n${tinta(cor)}}\n@page ${n}-livre {\n${livre}${semTopo}${tinta(cor)}}\n@page ${n}-inteira {\n${inteira}${tinta(cor)}}\n` +
        `.fluxo.${n} { page: ${n}; }\n.livre.${n} { page: ${n}-livre; }\n.livre.inteira.${n} { page: ${n}-inteira; }\n`
      );
    }).join('') +
    `.livre { width: ${w}mm; height: ${h - v}mm; }\n.livre.inteira { height: ${h}mm; }\n`
  );
}
/** O arquivo HTML mostra cada página como uma folha. Na tela não existem margens do @page: elas viram espaço interno. */
export function telaCss(pagina: Pagina, secoes: Secao[]) {
  const { largura: w, altura: h } = dimensoes(pagina), regra = (n: string, cor: string) => `.pagina${n} { background: ${cor}; }\n`;
  return (
    `@media screen {\nbody { padding: 24px 12px; background: #e8eaed; }\n` +
    `.pagina { width: ${w}mm; max-width: 100%; margin: 0 auto 24px; box-shadow: 0 1px 6px rgba(0, 0, 0, .18); }\n.pagina.livre { max-width: none; }\n` +
    `.pagina.fluxo { min-height: ${h}mm; padding: ${pagina.margemVertical}mm ${pagina.margemLateral}mm; }\n.pagina.livre { height: ${h}mm; }\n` +
    regra('', pagina.fundo ?? '#fff') + fundos({ secoes }).map((cor, i) => regra('.fundo-' + (i + 1), cor)).join('') + '}\n'
  );
}
