import purificar from 'dompurify';
import postcss from 'postcss';
import type { Bloco, Elemento, ElementoDeBloco } from './tipos';
import { PECAS } from './pecas';
export { PECAS };
const campo = /\{\{\s*([\p{L}\d_]+)\s*\}\}/gu;
export const camposDoHtml = (html: string) => [...new Set([...html.matchAll(campo)].map((m) => m[1]!))];
const rotulos: Record<string, string> = {
  titulo: 'Título',
  subtitulo: 'Subtítulo',
  rotulo: 'Rótulo',
  descricao: 'Descrição',
  numero: 'Número',
  situacao: 'Situação',
  variavel: 'Variável',
};
export function rotuloDoCampo(nome: string) {
  const chave = nome.toLowerCase();
  return Object.hasOwn(rotulos, chave)
    ? rotulos[chave]!
    : nome.charAt(0).toUpperCase() +
        nome
          .slice(1)
          .replaceAll('_', ' ')
          .replace(/(\d+)$/, ' $1');
}
export const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
/** Imagem de dentro do projeto ou embutida. O documento não carrega nada da internet nem de fora da pasta. */
export function enderecoLocal(endereco: string) {
  const e = endereco.replace(/[\0-\x20]/g, '').replace(/%2e/gi, '.');
  return /^data:image\//i.test(e) || !/^[a-z][a-z\d+.-]*:|^[/\\]|(?:^|[/\\])\.\.(?:[/\\]|$)/i.test(e);
}
const candidatosLocais = (srcset: string) =>
  srcset
    .split(/\s+/)
    .map((t) => t.replace(/^,+|,+$/g, ''))
    .every((t) => /^[\d.]+[wx]$/.test(t) || enderecoLocal(t));
/** `antes` termina dentro de um atributo de endereço? O valor de um campo entra depois da limpeza. */
function campoPermitido(antes: string, valor: string) {
  const tag = antes.slice(antes.lastIndexOf('<'));
  const m = tag.match(/[\s"'/](src|srcset|poster|background|(?:xlink:)?href)\s*=\s*(?:"([^"]*)|'([^']*)|([^\s"'>]*))$/i);
  if (!m) return true;
  const inteiro = (m[2] ?? m[3] ?? m[4] ?? '') + valor;
  if (/href/i.test(m[1]!) && !/^<(?:image|feimage|use)\b/i.test(tag))
    return !/^(?!https?:|mailto:)[a-z][a-z\d+.-]*:/i.test(inteiro.replace(/[\0-\x20]/g, ''));
  return /srcset/i.test(m[1]!) ? candidatosLocais(inteiro) : enderecoLocal(inteiro);
}
export function preencher(
  html: string,
  campos: Record<string, string>,
  exemplo: Record<string, string> = {},
) {
  let saida = '',
    fim = 0;
  for (const m of html.matchAll(campo)) {
    const nome = m[1]!;
    const valor =
      (Object.hasOwn(campos, nome) && campos[nome]) ||
      (Object.hasOwn(exemplo, nome) && exemplo[nome]) ||
      rotuloDoCampo(nome);
    saida += html.slice(fim, m.index);
    if (campoPermitido(saida, valor)) saida += escapar(valor);
    fim = m.index + m[0].length;
  }
  return saida + html.slice(fim);
}
export function nomeDoElemento(rotulo: string, usados: string[]) {
  const base =
    rotulo
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'elemento-sem-nome';
  let nome = base,
    i = 2;
  while (usados.includes(nome)) nome = base + '-' + i++;
  return nome;
}
function analisar(css: string) {
  const raiz = postcss.parse(css);
  return { raiz, regra: raiz.nodes.find((n) => n.type === 'rule') };
}
/** CSS que não dá para ler. `limparCss` devolve '' nesse caso: confira antes de gravar, para não apagar o estilo da pessoa. */
export function erroDoCss(css: string): string | null {
  try {
    analisar(css);
    return null;
  } catch (e) {
    const motivo = e instanceof postcss.CssSyntaxError ? e.reason : '';
    return motivo === 'Unclosed block'
      ? 'CSS: falta fechar uma chave }'
      : motivo === 'Unexpected }'
        ? 'CSS: há uma chave } sobrando'
        : 'CSS: confira a sintaxe';
  }
}
/** O mesmo erro ou, em CSS sem nenhuma regra, por que os controles de aparência não funcionam. */
export const problemaDoCss = (css: string): string | null =>
  erroDoCss(css) ?? (analisar(css).regra ? null : 'Crie uma regra no CSS para usar os ajustes');
export function lerPropriedade(css: string, nome: string): string | null {
  try {
    let valor: string | null = null;
    analisar(css).regra?.each((n) => {
      if (n.type === 'decl' && n.prop === nome) valor = n.value;
    });
    return valor;
  } catch {
    return null;
  }
}
export function mudarPropriedades(css: string, mudancas: Record<string, string | null>) {
  try {
    const { raiz, regra } = analisar(css);
    if (!regra) return css;
    for (const [prop, valor] of Object.entries(mudancas)) {
      let achou = false;
      regra.each((n) => {
        if (n.type !== 'decl' || n.prop !== prop) return;
        achou = true;
        if (valor === null) n.remove();
        else n.value = valor;
      });
      if (!achou && valor !== null) regra.append({ prop, value: valor });
    }
    regra.raws.semicolon = true;
    regra.raws.after = '\n';
    for (const n of regra.nodes) {
      n.raws.before = '\n  ';
      if (n.type === 'decl') n.raws.between = ': ';
    }
    return raiz.toString();
  } catch {
    return css;
  }
}
export function acrescentarPeca(html: string, css: string, indice: number) {
  const p = PECAS[indice];
  if (!p) return { html, css };
  const fim = html.search(/<\/[\w-]+>\s*$/);
  html =
    fim < 0
      ? [html, p.html].filter(Boolean).join('\n')
      : html.slice(0, fim).trimEnd() + '\n  ' + p.html + '\n' + html.slice(fim);
  let existe = false;
  try {
    postcss.parse(css).walkRules((r) => {
      if (p.seletor && r.selectors.includes(p.seletor)) existe = true;
    });
  } catch {
    return { html, css };
  }
  if (p.css && !existe) css = [css, p.css].filter(Boolean).join('\n');
  return { html, css };
}
/** Como o navegador lê: sem comentários e com os códigos trocados pelas letras. */
const lerCss = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\\([\da-f]{1,6})\s?|\\(.)/gi, (_, hex: string, c: string) => {
      const n = hex ? parseInt(hex, 16) : 0;
      return hex ? (n <= 0x10ffff ? String.fromCodePoint(n) : '') : c;
    });
/** Com `base-select`, a lista do `select` vira uma camada por cima do app, com posição e tamanho livres. */
function abreCamada(d: { prop: string; value: string }) {
  if (!/^(?:-\w+-)?appearance$/i.test(lerCss(d.prop).trim())) return false;
  const valor = lerCss(d.value);
  return /base/i.test(valor) || valor.includes('(');
}
function buscaFora(valorCss: string) {
  const valor = lerCss(valorCss);
  return (
    /(?:url|src)\s*\(\s*['"]?\s*(?:\/[\/\\]|(?!data:image\/)[a-z][\w+.-]*:)/i.test(valor) ||
    /image-set\s*\([^)]*(?:https?:|\/\/)/i.test(valor)
  );
}
export function limparCss(css: string) {
  try {
    const raiz = postcss.parse(css);
    raiz.walkAtRules((r) => {
      if (/^import$/i.test(r.name) || r.name.includes('\\') || /url\s*\(/i.test(r.params)) r.remove();
    });
    raiz.walkRules((r) => {
      if (/::picker/i.test(lerCss(r.selector))) r.remove();
    });
    raiz.walkDecls((d) => {
      if (buscaFora(d.value) || abreCamada(d)) d.remove();
    });
    return raiz.toString().replace(/<\/style/gi, '<\\/style');
  } catch {
    return '';
  }
}
export function criarLimpador(janela: Window) {
  const filtro = purificar(janela as Window & typeof globalThis);
  filtro.addHook('uponSanitizeAttribute', (no, a) => {
    const nome = a.attrName,
      deImagem = /^(?:image|feimage|use)$/i.test(no.nodeName);
    if (nome.startsWith('on')) a.keepAttr = false;
    else if (nome === 'style') a.attrValue = limparCss(a.attrValue);
    else if (nome === 'srcset') a.keepAttr = candidatosLocais(a.attrValue);
    else if (/^(?:src|poster|background)$/.test(nome) || (deImagem && /^(?:xlink:)?href$/.test(nome)))
      a.keepAttr = enderecoLocal(a.attrValue);
    else if (buscaFora(a.attrValue)) a.keepAttr = false;
  });
  return (html: string) =>
    filtro.sanitize(html, {
      // Abririam uma camada por cima de tudo, fora do isolamento, só com um clique.
      FORBID_ATTR: ['popover', 'popovertarget', 'popovertargetaction', 'command', 'commandfor'],
      FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'template'],
      USE_PROFILES: { html: true, svg: true },
    });
}
export function separarHtml(texto: string, janela: Window) {
  const doc = new (janela as Window & typeof globalThis).DOMParser().parseFromString(texto, 'text/html');
  const css = [...doc.querySelectorAll('style')].map((n) => n.textContent).join('\n');
  return {
    titulo: doc.title.trim() || null,
    html: criarLimpador(janela)(doc.body.innerHTML).trim(),
    css: limparCss(css),
  };
}
export function elementoParaBloco(e: Elemento, id: string): Bloco {
  if (e.tipo === 'bloco') return { ...structuredClone(e.bloco), id };
  if (e.tipo === 'funcao') return { tipo: 'item', id, modelo: e.nome, rotulo: e.rotulo, r: e.r, valores: {} };
  const { html, css, exemplo } = e;
  return {
    tipo: 'elemento',
    id,
    modelo: e.nome,
    campos: { ...exemplo },
    copia: { html, css, exemplo: { ...exemplo } },
  };
}
export function blocoParaElemento(b: Bloco, rotulo: string, usados: string[]): ElementoDeBloco {
  const { moldura, camada, grupo, escala, travado, ...bloco } = b;
  return {
    formato: 'rdarter/elemento',
    versao: 2,
    tipo: 'bloco',
    rotulo: rotulo.trim() || 'Elemento sem nome',
    nome: nomeDoElemento(rotulo, usados),
    bloco: structuredClone(bloco),
  };
}
/**
 * O shadow root isola os seletores, mas não a posição: `position: fixed` e `z-index` cobririam o app inteiro.
 * Por isso o hospedeiro da sombra fica dentro de uma caixa com este estilo, que `:host` não alcança.
 * `overflow: clip` faz o corte de `contain: paint`, que deslocaria o conteúdo em até meio ponto.
 * A folga deixa inteiras a sombra e a etiqueta que saem um pouco do elemento.
 */
export const estiloDoIsolamento = (cheio: boolean) =>
  'contain: layout; overflow: clip; overflow-clip-margin: 48px' + (cheio ? '; display: flex; flex-direction: column' : '');
export function montarSombra(html: string, css: string) {
  return (
    '<style>:host{display:block}:host([data-cheio]){flex:1 0 auto;display:flex;flex-direction:column}:host([data-cheio])>:not(style){flex:1 0 auto}*{box-sizing:border-box}img{max-width:100%}' +
    // A margem que o navegador dá ao parágrafo somaria com a distância entre blocos. A do CSS do elemento vence esta.
    ':where(:host>style+*){margin-top:0}:where(:host>:last-child){margin-bottom:0}\n' +
    limparCss(css) +
    '</style>\n' +
    html
  );
}
