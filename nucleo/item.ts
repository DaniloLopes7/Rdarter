import type { BlocoItem, ElementoDeFuncao, Pagina, ParteDoItem, Projeto, ResultadoDeBloco, ValorDeAjuste } from './tipos';
import { todosOsBlocos } from './blocos';
import { nomeDeVariavel } from './codigo-com-campos';
import { escapar, estiloDoIsolamento, montarSombra, nomeDoElemento, rotuloDoCampo } from './elemento';
import { lerFuncao, textoEmR, type Ajuste, type FuncaoR } from './funcao-r';
import { arredondar, dimensoes } from './geometria';
import { tabelaEmHtml } from './tabela-html';
export * from './funcao-r';

export const SEM_FUNCAO = 'Escreva uma função, como nome <- function(cor = "#1f5fbf") { … }.';
/** Largura e altura que a função recebe, em milímetros. */
export function tamanhoDoItem(b: BlocoItem, pagina: Pagina) {
  const util = dimensoes(pagina).largura - 2 * pagina.margemLateral, k = b.escala ?? 1, recuo = (2 * (b.estilo?.recuo ?? 0) * 25.4) / 96;
  const m = b.moldura, largura = Math.max(1, (m ? m.largura : b.largura === 'meia' ? util / 2 - 1.6 : util) / k - recuo);
  const altura = m ? (m.alturaAutomatica ? largura * 0.62 : m.altura / k - recuo) : b.alturaDoDesenho ?? largura * 0.62;
  return { largura: arredondar(largura), altura: arredondar(Math.max(1, altura)) };
}
export const medidaDoItem = (b: BlocoItem, pagina: Pagina): [number, number] => {
  const { largura, altura } = tamanhoDoItem(b, pagina);
  return [+(largura / 25.4).toFixed(3), +(altura / 25.4).toFixed(3)];
};

/** O valor que vale para o ajuste: o da pessoa, se ainda serve, ou o da função. */
export function valorDoAjuste(a: Ajuste, valores: Readonly<Record<string, ValorDeAjuste>>): ValorDeAjuste {
  const v = Object.hasOwn(valores, a.nome) ? valores[a.nome] : undefined;
  switch (a.tipo) {
    case 'numero': return typeof v === 'number' && Number.isFinite(v) ? (a.inteiro ? Math.round(v) : v) : a.padrao;
    case 'chave': return typeof v === 'boolean' ? v : a.padrao;
    case 'lista': return typeof v === 'string' && a.opcoes.includes(v) ? v : a.padrao;
    case 'cor': case 'texto': return typeof v === 'string' ? v : a.padrao;
    default: return typeof v === 'string' ? v : '';
  }
}
/** Ajustes que a função nova ainda tem, com o mesmo tipo. */
export const valoresQueServem = (r: string, valores: Readonly<Record<string, ValorDeAjuste>>) =>
  Object.fromEntries((lerFuncao(r)?.ajustes ?? []).flatMap((a) => (Object.hasOwn(valores, a.nome) && valorDoAjuste(a, valores) === valores[a.nome] ? [[a.nome, valores[a.nome]!]] : [])));

function chamada(f: FuncaoR, b: BlocoItem, pagina: Pagina): string {
  const tamanho = tamanhoDoItem(b, pagina), argumentos: string[] = [];
  for (const a of f.ajustes) {
    if (a.tipo === 'medida') { argumentos.push(`${a.nome} = ${a.nome === 'altura' ? tamanho.altura : tamanho.largura}`); continue; }
    const v = valorDoAjuste(a, b.valores);
    if (a.tipo === 'variavel') {
      if (!nomeDeVariavel(String(v))) return `stop(${textoEmR(`Escolha no painel a variável do ajuste “${a.rotulo}”.`)}, call. = FALSE)`;
      argumentos.push(`${a.nome} = ${v}`);
    } else if (a.tipo === 'lista' || v !== a.padrao)
      argumentos.push(`${a.nome} = ${typeof v === 'string' ? textoEmR(v) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v}`);
  }
  return `${f.nome}(${argumentos.join(', ')})`;
}
const sorteioDe = (f: FuncaoR, b: BlocoItem) => {
  const a = f.ajustes.find((x) => x.nome === 'sorteio' && x.tipo === 'numero');
  return a ? Number(valorDoAjuste(a, b.valores)) : null;
};
/** A função e a chamada dela, com os ajustes do bloco. O valor da última linha é o do item. */
export function codigoDoItem(b: BlocoItem, pagina: Pagina): string {
  const f = lerFuncao(b.r);
  if (!f) return `${b.r}\nstop(${textoEmR(SEM_FUNCAO)}, call. = FALSE)`;
  const s = sorteioDe(f, b);
  return `${b.r}\n${s === null ? '' : `set.seed(${s})\n`}${chamada(f, b, pagina)}`;
}
/** Para rodar fora do app: `mostrar_item` vem de r/ajudantes.R, que o arquivo leva no começo. */
export function codigoParaLevar(b: BlocoItem, pagina: Pagina): string {
  const f = lerFuncao(b.r), s = f && sorteioDe(f, b);
  return `local({\n${b.r}\nmostrar_item(${f ? chamada(f, b, pagina) : `stop(${textoEmR(SEM_FUNCAO)})`}${s === null ? '' : `, sorteio = ${s}`})\n})`;
}

const ATRIBUICAO = /^[ \t]*((?:\p{L}|\.(?!\d))[\p{L}\d._]*)[ \t]*(?:<-|=(?!=))/gmu;
/** Nomes criados pelos blocos de código que rodam antes do item, do mais novo para o mais antigo. */
export function variaveisAntesDe(p: Projeto, id: string): string[] {
  const nomes: string[] = [];
  for (const b of todosOsBlocos(p)) {
    if (b.id === id) break;
    if (b.tipo === 'codigo' && b.executar !== false) for (const m of b.r.matchAll(ATRIBUICAO)) nomes.unshift(m[1]!);
  }
  return [...new Set(nomes)];
}

/** `figura`: o que o Word recebe como imagem. Quem chama limpa antes o HTML das partes. */
export function htmlDoItem(rotulo: string, partes: readonly ParteDoItem[], graficos: readonly string[]): string {
  return [
    ...graficos.map((src) => `<div class="desenho figura"><img src="${escapar(src)}" alt="${escapar(rotulo)}"></div>`),
    ...partes.map((p) =>
      p.tipo === 'texto' ? `<div class="escrito">${p.paragrafos.map((t) => `<p>${escapar(t).replaceAll('\n', '<br>')}</p>`).join('')}</div>`
        : p.tipo === 'tabela' ? `<div class="tabela">${tabelaEmHtml(p.linhas, p.numericas.map((n) => (n ? 'right' : undefined)))}</div>`
          : `<div class="figura" style="${estiloDoIsolamento(false)}"><div><template shadowrootmode="open">${montarSombra(p.html, p.css)}</template></div></div>`),
  ].join('\n');
}

const eTexto = (v: unknown): v is string => typeof v === 'string';
const lista = (v: unknown, teste: (x: unknown) => boolean) => Array.isArray(v) && v.every(teste);
/** Confere o que veio do R ou do disco. */
export const partesValidas = (v: unknown): v is ParteDoItem[] => lista(v, (x) => {
  if (typeof x !== 'object' || x === null || !('tipo' in x)) return false;
  const p = x as Record<string, unknown>;
  return p.tipo === 'texto' ? lista(p.paragrafos, eTexto)
    : p.tipo === 'tabela' ? lista(p.linhas, (l) => lista(l, eTexto)) && lista(p.numericas, (n) => typeof n === 'boolean')
      : p.tipo === 'html' && eTexto(p.html) && eTexto(p.css);
});

type Dados = Required<Pick<ResultadoDeBloco, 'partes' | 'graficos'>>;
const MARCA = /<pre class="dados-do-item">([^<]*)<\/pre>/g;
const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#38': '&', '#60': '<', '#62': '>', '#96': '`', '#9': '\t', '#34': '"', '#39': "'" };
function lerDados(texto: string): Dados & { rotulo: string } {
  const d = JSON.parse(texto.replace(/&(\w+|#\d+);/g, (t, k: string) => ENTIDADES[k] ?? t)) as Record<string, unknown>;
  if (!partesValidas(d.partes) || !lista(d.graficos, eTexto)) throw Error('O R devolveu um item que não dá para ler.');
  return { rotulo: eTexto(d.rotulo) ? d.rotulo : 'Item', partes: d.partes, graficos: d.graficos as string[] };
}
/** Troca as marcas que o R escreveu pelo HTML de cada item. `limpar` recebe todos os trechos de uma vez. */
export async function montarItens(html: string, limpar: (trechos: string[]) => Promise<string[]>): Promise<string> {
  const itens = [...html.matchAll(MARCA)].map((m) => lerDados(m[1]!));
  if (!itens.length) return html;
  await limparPartes(itens.flatMap((d) => d.partes), limpar);
  let i = 0;
  return html.replace(MARCA, () => { const d = itens[i++]!; return htmlDoItem(d.rotulo, d.partes, d.graficos); });
}
/** Muda as próprias partes. */
export async function limparPartes(partes: readonly ParteDoItem[], limpar: (trechos: string[]) => Promise<string[]>) {
  const crus = partes.filter((p) => p.tipo === 'html');
  if (!crus.length) return;
  const limpos = await limpar(crus.map((p) => p.html));
  if (limpos.length !== crus.length) throw Error('Não foi possível limpar os itens.');
  crus.forEach((p, i) => { p.html = limpos[i]!; });
}

// ----- Arquivo do item: um .R comum, que também roda no RStudio -----
const CABECALHO = /^#\s*(Item do RDarter|Ícone):[ \t]*(.*?)[ \t]*(?:\r?\n|$)/i;
export const arquivoDoItem = (e: ElementoDeFuncao) => `# Item do RDarter: ${e.rotulo.replace(/\s+/g, ' ')}\n# Ícone: ${e.icone}\n${e.r.trimEnd()}\n`;
export function itemDoArquivo(texto: string, usados: string[]): ElementoDeFuncao | null {
  let r = texto.replace(/^\ufeff/, ''), rotulo = '', icone = 'item';
  for (let m = CABECALHO.exec(r); m; m = CABECALHO.exec(r)) {
    if (/^item/i.test(m[1]!)) rotulo = m[2]!; else if (/^[a-z][a-z0-9-]*$/i.test(m[2]!)) icone = m[2]!;
    r = r.slice(m[0].length);
  }
  const f = lerFuncao(r);
  if (!f) return null;
  rotulo ||= rotuloDoCampo(f.nome.replaceAll('.', '_'));
  return { formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: nomeDoElemento(rotulo, usados), rotulo, r: r.replace(/\r\n/g, '\n').trimEnd(), icone };
}
