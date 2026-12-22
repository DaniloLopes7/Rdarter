import type { Pagina } from './tipos';
import { dimensoes } from './geometria';
function textoCss(valor: string) {
  return (
    '"' +
    valor.replace(/["\\<\u0000-\u001f]/g, (c) =>
      c === '"' || c === '\\' ? '\\' + c : '\\' + c.charCodeAt(0).toString(16) + ' ',
    ) +
    '"'
  );
}
export function paginaCss(pagina: Pagina, titulo: string, hoje: string) {
  const { margemVertical: v, margemLateral: l, rodape } = pagina,
    { largura: w, altura: h } = dimensoes(pagina),
    fonte = "font: 11pt 'Times New Roman', serif; color: #5c626b;";
  const esq = [rodape.titulo && titulo, rodape.data && hoje].filter(Boolean).join(', ');
  const pe = (a: string, b: string) =>
    (esq ? `  @bottom-left { content: ${textoCss(esq)}; ${fonte}${a} }\n` : '') +
    (rodape.numero
      ? `  @bottom-right { content: "Página " counter(page) " de " counter(pages); ${fonte}${b} }\n`
      : '');
  return (
    `@page {\n  size: ${w}mm ${h}mm;\n  margin: ${v}mm ${l}mm;\n${pe('', '')}}\n` +
    `@page livre {\n  margin: 0 0 ${v}mm;\n${pe(` padding-left: ${l}mm;`, ` padding-right: ${l}mm;`)}}\n` +
    `@page inteira {\n  margin: 0;\n  @bottom-left { content: none }\n  @bottom-right { content: none }\n}\n` +
    `.livre { width: ${w}mm; height: ${h - v}mm; }\n.livre.inteira { height: ${h}mm; }\n`
  );
}
