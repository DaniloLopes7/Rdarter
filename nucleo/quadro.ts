import postcss from 'postcss';
import { camposDoHtml, escapar, lerPropriedade, mudarPropriedades, temCodigo } from './elemento';
import { classesDe, lerArvore, lerAtributo, porAtributo, todosOsNos, type No } from './html';
import type { Alvo, Caixa } from './geometria';
import type { ModeloDePeca } from './pecas';

/*
 * Um elemento montado por arraste é HTML e CSS comuns: <div class="quadro" data-quadro> com as peças como filhas diretas.
 * O lugar de cada peça é a margem da regra dela (`margin: Y 0 folga X`), e o tamanho é `width` e `height`, em px do desenho.
 * Nada aqui guarda outra versão do elemento: quem prefere escrever o código mexe no mesmo texto.
 */
export interface Desenho { html: string; css: string; exemplo: Readonly<Record<string, string>> }
export interface Lugar { x: number; y: number }
export interface PecaDoQuadro {
  indice: number; etiqueta: string; html: string;
  /** Classe que só esta peça tem. Sem uma, ela ainda não pode ser movida: ver `nomearPeca`. */
  classe: string | null;
}
export interface Quadro { largura: number; altura: number; /** Seletor da regra do quadro. */ seletor: string; pecas: PecaDoQuadro[] }

export const LARGURA_DO_QUADRO = 640, ALTURA_DO_QUADRO = 200;
export const QUADRO_VAZIO: Desenho = { html: '<div class="quadro" data-quadro>\n</div>', css: `.quadro {\n  width: ${LARGURA_DO_QUADRO}px;\n  min-height: ${ALTURA_DO_QUADRO}px;\n  border-radius: 16px;\n  background: #f3f5f7;\n  color: #17181a;\n}`, exemplo: {} };
/** A peça duplicada aparece um pouco abaixo, para não esconder a primeira. */
const PASSO_DA_COPIA = 16;

const acharQuadro = (html: string): No | undefined => /data-quadro/i.test(html) ? [...todosOsNos(lerArvore(html))].find((n) => lerAtributo(html, n, 'data-quadro') !== null) : undefined;
export const temQuadro = (html: string) => !!acharQuadro(html);
const px = (v: string | null) => { const m = /^\s*(-?[\d.]+)px\s*$/.exec(v ?? ''); return m ? Number(m[1]) : null; };
const seletorDe = (html: string, no: No) => { const [c] = classesDe(html, no); return c ? '.' + c : '[data-quadro]'; };

export function medidaDoQuadro(html: string, css: string): { largura: number; altura: number; seletor: string } | null {
  const no = acharQuadro(html);
  if (!no) return null;
  const seletor = seletorDe(html, no);
  return { largura: Math.max(1, px(lerPropriedade(css, 'width', seletor)) ?? LARGURA_DO_QUADRO), altura: px(lerPropriedade(css, 'min-height', seletor)) ?? px(lerPropriedade(css, 'height', seletor)) ?? 0, seletor };
}
export function lerQuadro(html: string, css: string): Quadro | null {
  const no = acharQuadro(html), medida = medidaDoQuadro(html, css);
  if (!no || !medida) return null;
  const todas = no.filhos.map((f) => classesDe(html, f)), vezes = new Map<string, number>();
  for (const c of todas.flat()) vezes.set(c, (vezes.get(c) ?? 0) + 1);
  return { ...medida, pecas: no.filhos.map((f, indice) => ({ indice, etiqueta: f.etiqueta, html: html.slice(f.de, f.ate), classe: todas[indice]!.find((c) => vezes.get(c) === 1 && /^[a-z_][\w-]*$/i.test(c)) ?? null })) };
}
const noDaPeca = (html: string, classe: string) => { const i = lerQuadro(html, '')?.pecas.findIndex((p) => p.classe === classe) ?? -1; return i < 0 ? undefined : acharQuadro(html)!.filhos[i]; };

/**
 * O espaço que o código tem dentro da caixa, em px do desenho. `largura: null`: o elemento acompanha a do documento.
 * `letra`: a que o CSS da peça pede. O R precisa saber das duas antes de desenhar o gráfico e quebrar as linhas.
 */
export function vagaDoCodigo(html: string, css: string): { largura: number | null; recuo: number; letra: number | null } {
  const alvo = html.search(/\{\{\s*codigo_r\s*\}\}/), quadro = medidaDoQuadro(html, css);
  let largura: number | null = quadro?.largura ?? null, recuo = 0, letra: number | null = null;
  for (let nos = lerArvore(html); ;) {
    const no = nos.find((n) => n.abre <= alvo && alvo < n.fecha);
    if (!no) return { largura, recuo, letra };
    for (const c of classesDe(html, no)) {
      const ler = (nome: string) => lerPropriedade(css, nome, '.' + c), lados = (ler('padding') ?? '').trim().split(/\s+/), propria = px(ler('width'));
      const direita = px(ler('padding-right')) ?? px(lados[1] ?? lados[0]!) ?? 0, esquerda = px(ler('padding-left')) ?? px(lados[3] ?? lados[1] ?? lados[0]!) ?? 0;
      if (propria !== null) { largura = propria; recuo = 0; }
      recuo += direita + esquerda;
      letra = px(ler('font-size')) ?? letra;
    }
    nos = no.filhos;
  }
}

// ----- Nomes -----
const usaClasse = (c: Pick<Desenho, 'html' | 'css'>, nome: string) => new RegExp(`\\.${nome}(?![\\w-])`).test(c.css) || [...todosOsNos(lerArvore(c.html))].some((n) => classesDe(c.html, n).includes(nome));
function classeLivre(c: Pick<Desenho, 'html' | 'css'>, base: string) {
  let nome = base;
  for (let n = 2; usaClasse(c, nome); n++) nome = `${base}-${n}`;
  return nome;
}
/** Troca os campos que já existem por outros livres e leva o exemplo de cada um. */
function comCamposLivres(html: string, exemplo: Readonly<Record<string, string>>, usados: readonly string[]) {
  const ocupados = new Set(usados), nomes = new Map<string, string>(), novo: Record<string, string> = {};
  for (const campo of camposDoHtml(html)) {
    const base = campo.replace(/_\d+$/, '');
    let nome = campo;
    for (let n = 2; ocupados.has(nome); n++) nome = `${base}_${n}`;
    ocupados.add(nome);
    nomes.set(campo, nome);
    if (Object.hasOwn(exemplo, campo)) novo[nome] = exemplo[campo]!;
  }
  return { html: html.replace(/\{\{\s*([\p{L}\d_]+)\s*\}\}/gu, (_, n: string) => `{{${nomes.get(n)}}}`), exemplo: novo };
}
/** Quem monta a caixa escolhe se o código já entra no documento rodando. Cada uso pode mudar depois. */
export const SEM_EXECUTAR = 'data-sem-executar';
export const entraRodando = (html: string) => ![...todosOsNos(lerArvore(html))].some((n) => lerAtributo(html, n, SEM_EXECUTAR) !== null);

// ----- Inserir e tirar -----
const margem = ({ x, y }: Lugar, folga = '0') => `${Math.round(y)}px 0 ${folga} ${Math.round(x)}px`;
/** Com quadro, a peça vai para `lugar`. Sem ele, entra na sequência, no fim do elemento. */
export function inserirPeca(d: Desenho, p: ModeloDePeca, lugar: Lugar = { x: 24, y: 24 }): { desenho: Desenho; classe: string } {
  const classe = classeLivre(d, p.classe), quadro = acharQuadro(d.html);
  const { html, exemplo } = comCamposLivres(p.html.replace('class="&', `class="${classe}`), p.exemplo, camposDoHtml(d.html));
  const posicao = quadro ? [`margin: ${margem(lugar, p.folga ? p.folga + 'px' : '0')};`, ...(p.largura ? [`width: ${p.largura}px;`] : []), ...(p.altura ? [`height: ${p.altura}px;`] : [])] : ['margin: 0 0 12px;', ...(p.altura ? [`height: ${p.altura}px;`] : [])];
  const css = p.css.replace('& {\n', `& {\n${posicao.map((l) => `  ${l}\n`).join('')}`).replace(/&/g, '.' + classe);
  const fim = quadro ? quadro.fecha : d.html.search(/<\/[\w-]+>\s*$/);
  return {
    classe,
    desenho: {
      html: fim < 0 ? [d.html, html].filter(Boolean).join('\n') : d.html.slice(0, fim).trimEnd() + '\n  ' + html + '\n' + d.html.slice(fim),
      css: [d.css.trimEnd(), css].filter(Boolean).join('\n'), exemplo: { ...d.exemplo, ...exemplo },
    },
  };
}
const daPeca = (seletor: string, classe: string) => new RegExp(`^\\.${classe}(?![\\w-])`).test(seletor.trim());
function comRegras(css: string, f: (raiz: postcss.Root) => void): string {
  const raiz = postcss.parse(css);
  f(raiz);
  return raiz.toString();
}
export function tirarPecas(d: Desenho, classes: readonly string[]): Desenho {
  let { html } = d;
  for (const c of classes) {
    const no = noDaPeca(html, c);
    if (no) html = html.slice(0, no.de).replace(/\n?[ \t]*$/, '') + html.slice(no.ate);
  }
  const css = comRegras(d.css, (raiz) => raiz.walkRules((r) => { if (r.selectors.every((s) => classes.some((c) => daPeca(s, c)))) r.remove(); }));
  const ficam = new Set(camposDoHtml(html)), eram = new Set(camposDoHtml(d.html));
  return { html, css, exemplo: Object.fromEntries(Object.entries(d.exemplo).filter(([c]) => ficam.has(c) || !eram.has(c))) };
}
/** `lugares`: onde cada peça está agora. */
export function duplicarPecas(d: Desenho, classes: readonly string[], lugares: Readonly<Record<string, Lugar>>): { desenho: Desenho; classes: string[] } {
  const novas: string[] = [];
  for (const c of classes) {
    const no = noDaPeca(d.html, c), quadro = acharQuadro(d.html);
    if (!no || !quadro || temCodigo(d.html.slice(no.de, no.ate))) continue;
    const nova = classeLivre(d, c.replace(/-\d+$/, '')), original = d.html.slice(no.de, no.ate), raiz = lerArvore(original)[0]!;
    const { html, exemplo } = comCamposLivres(porAtributo(original, raiz, 'class', classesDe(original, raiz).map((x) => x === c ? nova : x).join(' ')), d.exemplo, camposDoHtml(d.html));
    const css = comRegras(d.css, (r) => {
      const copias = r.nodes.filter((n): n is postcss.Rule => n.type === 'rule' && n.selectors.every((s) => daPeca(s, c)));
      for (const n of copias) r.append(n.clone({ selectors: n.selectors.map((s) => s.trim().replace('.' + c, '.' + nova)), raws: { ...n.raws, before: '\n' } }));
    });
    d = { html: d.html.slice(0, quadro.fecha).trimEnd() + '\n  ' + html + '\n' + d.html.slice(quadro.fecha), css, exemplo: { ...d.exemplo, ...exemplo } };
    const { x, y } = lugares[c] ?? { x: 0, y: 0 };
    d = moverPecas(d, { [nova]: { x: x + PASSO_DA_COPIA, y: y + PASSO_DA_COPIA } });
    novas.push(nova);
  }
  return { desenho: d, classes: novas };
}

// ----- Lugar, tamanho e ordem -----
/** A folga embaixo de uma tabela ou lista afasta o fim do quadro quando ela cresce. */
function folgaDe(css: string, classe: string) {
  const partes = (lerPropriedade(css, 'margin', '.' + classe) ?? '').trim().split(/\s+/);
  return partes.length > 2 ? partes[2]! : lerPropriedade(css, 'margin-bottom', '.' + classe) ?? '0';
}
export function moverPecas(d: Desenho, lugares: Readonly<Record<string, Lugar>>): Desenho {
  let { css } = d;
  for (const [c, lugar] of Object.entries(lugares)) css = mudarPropriedades(css, { 'margin-top': null, 'margin-right': null, 'margin-bottom': null, 'margin-left': null, margin: margem(lugar, folgaDe(css, c)) }, '.' + c);
  return css === d.css ? d : { ...d, css };
}
/** Uma imagem ou caixa tem a altura exata. As outras peças têm uma altura mínima: o conteúdo que cresce empurra o fim, e não fica por cima do resto. */
const alturaDe = (css: string, classe: string) => (lerPropriedade(css, 'height', '.' + classe) !== null ? 'height' : 'min-height');
export const alturaDaPeca = (css: string, classe: string) => px(lerPropriedade(css, alturaDe(css, classe), '.' + classe));
/** `altura: null` segue o conteúdo. */
export function medirPeca(d: Desenho, classe: string, m: Lugar & { largura: number; altura: number | null }): Desenho {
  const movida = moverPecas(d, { [classe]: m });
  const altura: Record<string, string | null> = m.altura === null ? { height: null, 'min-height': null } : { [alturaDe(d.css, classe)]: `${Math.max(1, Math.round(m.altura))}px` };
  return { ...movida, css: mudarPropriedades(movida.css, { width: `${Math.max(1, Math.round(m.largura))}px`, ...altura }, '.' + classe) };
}
export function mudarQuadro(d: Desenho, m: { largura?: number; altura?: number }): Desenho {
  const q = medidaDoQuadro(d.html, d.css);
  if (!q) return d;
  return { ...d, css: mudarPropriedades(d.css, { ...(m.largura && { width: `${Math.round(m.largura)}px` }), ...(m.altura !== undefined && { 'min-height': `${Math.round(m.altura)}px` }) }, q.seletor) };
}
/** Linhas em que uma peça encosta ao ser arrastada: as bordas e o meio do quadro, a margem de 24 px e as outras peças. */
export function alvosDoQuadro({ largura, altura }: { largura: number; altura: number }, outras: readonly Caixa[]): { x: Alvo[]; y: Alvo[] } {
  const linhas = (total: number, ate: number): Alvo[] => [0, 24, total / 2, total - 24, total].map((em) => ({ em, de: 0, ate })), x = linhas(largura, altura), y = linhas(altura, largura);
  for (const c of outras) for (const k of [0, 0.5, 1]) {
    x.push({ em: c.x + c.largura * k, de: c.y, ate: c.y + c.altura });
    y.push({ em: c.y + c.altura * k, de: c.x, ate: c.x + c.largura });
  }
  return { x, y };
}
export type Alinhamento = 'esquerda' | 'centro' | 'direita' | 'topo' | 'meio' | 'base';
/** Uma peça sozinha se alinha com o quadro; várias, com o espaço que ocupam juntas. */
export function alinharPecas(caixas: Readonly<Record<string, Caixa>>, quadro: { largura: number; altura: number }, como: Alinhamento): Record<string, Lugar> {
  const todas = Object.values(caixas), so = todas.length < 2;
  const x0 = so ? 0 : Math.min(...todas.map((c) => c.x)), y0 = so ? 0 : Math.min(...todas.map((c) => c.y));
  const x1 = so ? quadro.largura : Math.max(...todas.map((c) => c.x + c.largura)), y1 = so ? quadro.altura : Math.max(...todas.map((c) => c.y + c.altura));
  return Object.fromEntries(Object.entries(caixas).map(([nome, c]) => [nome, {
    x: como === 'esquerda' ? x0 : como === 'direita' ? x1 - c.largura : como === 'centro' ? (x0 + x1 - c.largura) / 2 : c.x,
    y: como === 'topo' ? y0 : como === 'base' ? y1 - c.altura : como === 'meio' ? (y0 + y1 - c.altura) / 2 : c.y,
  }]));
}
/** Quem vem depois no código fica na frente. */
export function levarPecas(d: Desenho, classes: readonly string[], para: 'frente' | 'tras'): Desenho {
  const quadro = acharQuadro(d.html), pecas = lerQuadro(d.html, '')?.pecas;
  if (!quadro || !pecas?.length) return d;
  const levadas = pecas.filter((p) => p.classe && classes.includes(p.classe)), outras = pecas.filter((p) => !levadas.includes(p)), ordem = para === 'frente' ? [...outras, ...levadas] : [...levadas, ...outras];
  if (ordem.every((p, i) => p.indice === i)) return d;
  // Só as peças trocam de lugar: o que há entre elas, como um comentário, fica onde estava.
  let html = '', fim = 0;
  quadro.filhos.forEach((f, i) => { html += d.html.slice(fim, f.de) + ordem[i]!.html; fim = f.ate; });
  return { ...d, html: html + d.html.slice(fim) };
}
/** Uma peça escrita à mão pode não ter classe só dela, e sem ela não há onde escrever o lugar. */
export function nomearPeca(d: Desenho, indice: number): { desenho: Desenho; classe: string } {
  const p = lerQuadro(d.html, '')?.pecas[indice];
  if (!p) throw Error('Esta peça não está mais no elemento.');
  if (p.classe) return { desenho: d, classe: p.classe };
  const no = acharQuadro(d.html)!.filhos[indice]!, classe = classeLivre(d, 'peca');
  return { desenho: { ...d, html: porAtributo(d.html, no, 'class', [...classesDe(d.html, no), classe].join(' ')) }, classe };
}
/** Põe em um quadro o que foi escrito em fluxo: tudo o que existe vira uma peça só, com o tamanho que tinha na tela. */
export function emQuadro(d: Desenho, tamanho: { largura: number; altura: number }): Desenho {
  if (temQuadro(d.html)) return d;
  const miolo = d.html.trim(), [no, ...mais] = lerArvore(miolo), sozinho = no && !mais.length && no.de === 0 && no.ate === miolo.length;
  const classe = sozinho ? classesDe(miolo, no)[0] : undefined, dentro = classe ?? classeLivre(d, 'conteudo'), nome = classeLivre(d, 'quadro');
  const peca = classe || !miolo ? miolo : sozinho ? porAtributo(miolo, no, 'class', dentro) : `<div class="${dentro}">${miolo}</div>`;
  const html = `<div class="${nome}" data-quadro>\n${peca ? `  ${peca}\n` : ''}</div>`;
  const css = [`.${nome} {\n  width: ${Math.round(tamanho.largura)}px;\n  min-height: ${Math.round(tamanho.altura)}px;\n}`, d.css].filter(Boolean).join('\n');
  return peca ? medirPeca({ ...d, html, css }, dentro, { x: 0, y: 0, largura: tamanho.largura, altura: null }) : { ...d, html, css };
}

// ----- Conteúdo -----
const LETRAS: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' };
const emTexto = (html: string) => html.replace(/&(?:#(\d+)|(\w+));/g, (t, n: string | undefined, nome: string) => n ? String.fromCodePoint(Number(n)) : LETRAS[nome] ?? t);
/** O texto de uma peça que só tem texto. `campo`: ela é um campo sozinho, e muda a cada uso. */
export function textoDaPeca(html: string, classe: string): { texto: string; campo: string | null } | null {
  const no = noDaPeca(html, classe);
  if (!no || no.filhos.length || no.fecha === no.ate || ['data-tabela', 'data-lista', 'data-barras'].some((m) => lerAtributo(html, no, m) !== null)) return null;
  const cru = html.slice(no.abre, no.fecha), campo = /^\s*\{\{\s*([\p{L}\d_]+)\s*\}\}\s*$/u.exec(cru)?.[1] ?? null;
  // Um campo no meio de um texto, como "Fonte: {{fonte}}", só se edita pelo valor dele.
  return !campo && cru.includes('{{') ? null : { texto: emTexto(cru), campo };
}
/** Escreve um texto fixo. Chaves digitadas não viram campo. */
export function porTextoNaPeca(d: Desenho, classe: string, texto: string): Desenho {
  const no = noDaPeca(d.html, classe);
  return no ? { ...d, html: d.html.slice(0, no.abre) + escapar(texto).replaceAll('{{', '{&#123;') + d.html.slice(no.fecha) } : d;
}
/** O texto da peça passa a ser um campo, com o que estava escrito como exemplo. */
export function virarCampo(d: Desenho, classe: string, base = 'texto'): Desenho {
  const no = noDaPeca(d.html, classe), atual = textoDaPeca(d.html, classe);
  if (!no || !atual || atual.campo) return d;
  const { html, exemplo } = comCamposLivres(`{{${base}}}`, { [base]: atual.texto }, camposDoHtml(d.html));
  return { ...d, html: d.html.slice(0, no.abre) + html + d.html.slice(no.fecha), exemplo: { ...d.exemplo, ...exemplo } };
}
export const marcaDaPeca = (html: string, classe: string, marca: string) => { const no = noDaPeca(html, classe); return !!no && lerAtributo(html, no, marca) !== null; };
export function mudarMarca(d: Desenho, classe: string, marca: string, ligada: boolean): Desenho {
  const no = noDaPeca(d.html, classe);
  return no ? { ...d, html: porAtributo(d.html, no, marca, ligada ? '' : null) } : d;
}
