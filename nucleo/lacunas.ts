import type { Bloco, Moldura, Secao } from './tipos';
import { escapar } from './elemento';
import { imagemDoApp, IMAGENS_DO_APP } from './imagens-do-app';
import { larguraDoTexto, letrasPorLinha, MM_POR_PX, quebrar, type Letra } from './medir-letra';

export type TipoDeLacuna = 'titulo' | 'texto' | 'tabela' | 'numeros' | 'nomes' | 'sim-nao' | 'foto';
/** Uma parte da página que muda de um documento para outro. */
export interface Lacuna {
  chave: string; tipo: TipoDeLacuna; exemplo: string;
  /** Id do bloco em que a lacuna está. */
  bloco: string;
  /** Quantas letras cabem, mais ou menos. Em `nomes`, em cada nome. */
  cabem?: number;
  /** Quantos valores o gráfico espera. */
  quantos?: number;
}
export interface Preenchida { secao: Secao; avisos: string[]; /** Chaves que ficaram com o texto do exemplo. */ doExemplo: string[] }

const soTexto = (html: string) => html.replace(/<br\s*\/?>/g, '\n').replace(/<\/p>\s*<p[^>]*>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&(?:#(\d+)|(lt|gt|quot|nbsp|amp));/g, (_, n: string | undefined, nome: string) => (n ? String.fromCodePoint(Number(n)) : ({ lt: '<', gt: '>', quot: '"', nbsp: ' ', amp: '&' })[nome]!));
const paraHtml = (t: string) => '<p>' + escapar(t).replaceAll('\n', '<br>') + '</p>';
/** Um título é grande demais para quebrar em qualquer lugar: ele encolhe até caber. */
const GRANDE = 28, MENOR_LETRA = 11;

// ----- O espaço -----
const molduraDe = (b: Bloco): Moldura => b.moldura ?? { x: 0, y: 0, largura: 210, altura: 12, alturaAutomatica: true };
const folhaToda = (s: Secao) => s.blocos.reduce((h, b) => Math.max(h, b.moldura && !b.moldura.alturaAutomatica ? b.moldura.y + b.moldura.altura : 0), 0) || 297;
const cobre = (m: Moldura, x: number, y: number) => m.x <= x && x <= m.x + m.largura && m.y <= y && y <= m.y + m.altura;
/** Até onde o texto pode descer: o próximo conteúdo, ou o fim do cartão em que ele está. */
function alturaLivre(s: Secao, b: Bloco): number {
  const m = molduraDe(b), i = s.blocos.indexOf(b);
  let fim = folhaToda(s) - 7;
  for (const [j, o] of s.blocos.entries()) if (o !== b) {
    const q = molduraDe(o);
    if (!q.alturaAutomatica && j < i && cobre(q, m.x + 1, m.y + 1)) fim = Math.min(fim, q.y + q.altura - 3);
    else if (q.y > m.y + 1.5 && q.x < m.x + m.largura - 1 && q.x + q.largura > m.x + 1) fim = Math.min(fim, q.y - 0.8);
  }
  return fim - m.y;
}
const alturaDe = (linhas: number, l: Letra) => linhas * (l.tamanho ?? 16) * (l.entrelinha ?? 1.5) * MM_POR_PX;
interface Espaco { largura: number; altura: number; linhas: number }
function espacoDoTexto(s: Secao, b: Bloco, exemplo: string, l: Letra): Espaco {
  const m = molduraDe(b), largura = m.largura + 0.3, antes = quebrar(exemplo, largura, l), usada = alturaDe(antes.length, l), livre = alturaLivre(s, b);
  const grande = (l.tamanho ?? 16) >= GRANDE, linhas = grande ? antes.length + 1 : Math.max(8, antes.length + 2);
  const altura = Math.max(usada, Math.min(livre, grande ? usada * 1.35 : alturaDe(linhas, l)));
  // Um exemplo mais largo que a caixa já foi conferido a olho: ele vale como medida.
  return { largura: Math.max(largura, ...antes.map((t) => larguraDoTexto(t, l))), altura: altura + 0.1, linhas };
}
const cabeNo = (t: string, e: Espaco, l: Letra) => { const linhas = quebrar(t, e.largura, l); return alturaDe(linhas.length, l) <= e.altura && linhas.every((x) => larguraDoTexto(x, l) <= e.largura); };
/** O maior tamanho em que o texto cabe, sem passar do original. `null`: nem no menor. */
function encolher(t: string, e: Espaco, l: Letra): number | null {
  const cheio = l.tamanho ?? 16, menor = cheio >= GRANDE ? Math.max(20, cheio * 0.45) : Math.max(Math.min(MENOR_LETRA, cheio), cheio * 0.88);
  for (let n = cheio; n >= menor; n -= Math.max(0.5, cheio * 0.02)) if (cabeNo(t, e, { ...l, tamanho: n })) return Math.round(n * 2) / 2;
  return cabeNo(t, e, { ...l, tamanho: menor }) ? menor : null;
}
const quantasCabem = (e: Espaco, l: Letra) => letrasPorLinha(e.largura, l) * Math.max(1, Math.floor(e.altura / alturaDe(1, l) + 0.02));

// ----- Textos dentro de uma peça em HTML -----
const LETRA_DO_CSS = /font: (?:(\d+) )?([\d.]+)px\/([\d.]+) '([^']+)'/;
function letraDaPeca(b: Extract<Bloco, { tipo: 'elemento' }>): Letra | null {
  const css = b.copia?.css ?? '', f = LETRA_DO_CSS.exec(css);
  return f && { fonte: f[4]!, tamanho: Number(f[2]), entrelinha: Number(f[3]), peso: Number(f[1] ?? 400), espacamento: Number(/letter-spacing: (-?[\d.]+)em/.exec(css)?.[1] ?? 0) };
}
/** Etiqueta e manchete não quebram linha: a largura é a única medida. */
function espacoDaPeca(b: Extract<Bloco, { tipo: 'elemento' }>, exemplo: string, l: Letra): Espaco {
  const folga = b.modelo === 'rdarter-etiqueta' ? 2.4 * l.tamanho! * MM_POR_PX + 0.6 : 0, linhas = exemplo.split('\n').length;
  return { largura: Math.max(molduraDe(b).largura - folga, ...exemplo.split('\n').map((t) => larguraDoTexto(t, l))) + 0.3, altura: alturaDe(linhas, l) + 0.1, linhas };
}

// ----- Dados de um gráfico: as primeiras linhas do código, antes de "# desenho" -----
const DADO = /^([a-z_][a-z0-9_]*) <- (.+)$/;
type Dado = { nome: string; codigo: string; tipo: 'numeros' | 'nomes' | 'sim-nao'; valores: string[]; lista: boolean };
/** Separa pelas vírgulas que estão fora das aspas. */
const separar = (t: string) => (t.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^,]+/g) ?? []).map((x) => x.trim()).filter(Boolean);
const semAspas = (t: string) => (/^(["']).*\1$/s.test(t) ? t.slice(1, -1).replace(/\\(n|.)/g, (_, c: string) => (c === 'n' ? '\n' : c)) : t);
const comAspas = (t: string) => '"' + t.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
function lerDados(r: string): Dado[] {
  if (!/^# desenho$/m.test(r)) return [];
  return r.split(/^# desenho$/m)[0]!.split('\n').flatMap((linha): Dado[] => {
    const m = DADO.exec(linha.trim());
    if (!m) return [];
    const [, nome, codigo] = m as unknown as [string, string, string], faixa = /^(-?\d+):(-?\d+)$/.exec(codigo);
    if (faixa) { const a = Number(faixa[1]), b = Number(faixa[2]); return [{ nome, codigo, tipo: 'numeros', lista: true, valores: Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => String(a + (b < a ? -i : i))) }]; }
    const dentro = /^c\((.*)\)$/s.exec(codigo), partes = separar(dentro ? dentro[1]! : codigo);
    return [{ nome, codigo, tipo: /["']/.test(codigo) ? 'nomes' : /\b(TRUE|FALSE)\b/.test(codigo) ? 'sim-nao' : 'numeros', valores: partes.map(semAspas), lista: !!dentro }];
  });
}
function escreverDado(d: Dado, chave: string, valor: unknown): string {
  const partes = Array.isArray(valor) ? valor.map(String) : typeof valor === 'string' ? (d.lista || d.tipo !== 'nomes' ? separar(valor.trim().replace(/^(?:c\(|\[)|[)\]]$/g, '')).map(semAspas) : [semAspas(valor)]) : [String(valor)];
  if (partes.length !== d.valores.length) throw Error(`${chave} tem ${d.valores.length} ${d.valores.length === 1 ? 'valor' : 'valores'}, e você mandou ${partes.length}. Com outra quantidade, use desenhar_pagina com um gráfico, que aceita o número que você tiver.`);
  const escritos = partes.map((p) => {
    if (d.tipo === 'nomes') return comAspas(p);
    if (d.tipo === 'sim-nao') { if (!/^(true|false|sim|não|nao)$/i.test(p)) throw Error(`${chave} só aceita TRUE ou FALSE, e não “${p}”.`); return /^(true|sim)$/i.test(p) ? 'TRUE' : 'FALSE'; }
    const n = Number(p.replace('−', '-'));
    if (!p.trim() || !Number.isFinite(n)) throw Error(`${chave} só aceita número, com ponto nos decimais, e não “${p}”.`);
    return String(n);
  });
  return d.lista ? `c(${escritos.join(',')})` : escritos[0]!;
}
const mostrarDado = (d: Dado) => d.valores.map((v) => (d.tipo === 'nomes' ? comAspas(v) : v)).join(', ');

// ----- A página -----
const textoDe = (b: Bloco) => (b.tipo === 'texto' ? soTexto(b.html) : b.tipo === 'elemento' && Object.keys(b.campos).length === 1 ? Object.values(b.campos)[0]! : '');
/** O número da página muda com o lugar dela, e quem cuida disso é o RDarter. */
function ehNumero(b: Bloco, indice: number, fim: number) {
  const m = molduraDe(b);
  return b.tipo === 'texto' && (m.y < 20 || m.y > fim - 20) && new RegExp(`^0?${indice + 1}$`).test(textoDe(b));
}
/** Os algarismos 1, 2, 3… que numeram os cartões de uma página. São desenho, e não conteúdo. */
function ordens(s: Secao): Set<string> {
  const grupos = new Map<string, Bloco[]>();
  for (const b of s.blocos) if (/^0?\d$/.test(textoDe(b))) { const k = b.tipo === 'elemento' ? b.modelo : `${b.estilo?.tamanho} ${b.estilo?.fonte}`; grupos.set(k, [...(grupos.get(k) ?? []), b]); }
  return new Set([...grupos.values()].filter((g) => g.length >= 3 && g.every((b, i) => Number(textoDe(b)) === i + 1)).flatMap((g) => g.map((b) => b.id)));
}
const NOME_DA_FOTO = /^imagens\/app-(.+)\.jpg$/;

interface Achada extends Lacuna { bruto?: Dado; campo?: string }
function achar(s: Secao, indice: number): Achada[] {
  const fim = folhaToda(s), lista: Achada[] = [], ordem = ordens(s);
  let t = 0, tabela = 0, dados = 0, foto = 0;
  for (const b of s.blocos) {
    if (b.tipo === 'texto') {
      const exemplo = textoDe(b);
      if (ehNumero(b, indice, fim) || ordem.has(b.id)) continue;
      const l = b.estilo ?? {};
      lista.push({ chave: 't' + ++t, tipo: (l.tamanho ?? 16) >= GRANDE ? 'titulo' : 'texto', exemplo, bloco: b.id, cabem: quantasCabem(espacoDoTexto(s, b, exemplo, l), l) });
    } else if (b.tipo === 'elemento') {
      if (ordem.has(b.id)) continue;
      const l = letraDaPeca(b);
      for (const [campo, exemplo] of Object.entries(b.campos))
        lista.push({ chave: 't' + ++t, tipo: (l?.tamanho ?? 16) >= GRANDE && campo === 'titulo' ? 'titulo' : 'texto', exemplo, bloco: b.id, campo, cabem: l ? quantasCabem(espacoDaPeca(b, exemplo, l), l) : Math.ceil(exemplo.length * 1.2) + 2 });
    } else if (b.tipo === 'tabela') {
      lista.push({ chave: 'tabela' + ++tabela, tipo: 'tabela', exemplo: b.linhas.map((l) => l.join(' | ')).join('\n'), bloco: b.id });
    } else if (b.tipo === 'codigo') {
      const achados = lerDados(b.r);
      if (achados.length) dados++;
      for (const d of achados) lista.push({ chave: `dados${dados}.${d.nome}`, tipo: d.tipo, exemplo: mostrarDado(d), bloco: b.id, quantos: d.valores.length, bruto: d, ...(d.tipo === 'nomes' && { cabem: Math.ceil(Math.max(...d.valores.flatMap((v) => v.split('\n')).map((v) => v.length)) * 1.25) + 1 }) });
    } else if (b.tipo === 'imagem') lista.push({ chave: 'foto' + ++foto, tipo: 'foto', exemplo: NOME_DA_FOTO.exec(b.arquivo)?.[1] ?? b.arquivo, bloco: b.id });
  }
  return lista;
}
/** `indice` é o lugar da página no documento de onde ela vem, a partir de zero. */
export const lacunasDaPagina = (s: Secao, indice = 0): Lacuna[] => achar(s, indice).map(({ bruto: _, campo: _c, ...l }) => l);
export const lerLacunas = (s: Secao, indice = 0): Record<string, string> => Object.fromEntries(achar(s, indice).map((l) => [l.chave, l.exemplo]));

/** Muda o número escrito no alto ou no pé da página, quando ela troca de lugar. */
export function numerarPagina(s: Secao, de: number, para: number): Secao {
  const fim = folhaToda(s);
  return de === para ? s : { ...s, blocos: s.blocos.map((b) => (b.tipo === 'texto' && ehNumero(b, de, fim) ? { ...b, html: paraHtml(textoDe(b).replace(String(de + 1), String(para + 1))) } : b)) };
}
/** O texto sai da página, mas o lugar dele fica: assim `t6` continua a ser o mesmo texto depois que alguém apaga `t3`. */
const semLetras = (b: Bloco): Bloco => (b.tipo === 'texto' ? { ...b, html: '<p></p>' } : { tipo: 'texto', id: b.id, html: '<p></p>', ...(b.moldura && { moldura: b.moldura }), ...(b.camada !== undefined && { camada: b.camada }), estilo: { fonte: (b.tipo === 'elemento' && letraDaPeca(b)?.fonte) || 'Inter', tamanho: 13 } });
/** Troca o que veio em `conteudo` e deixa o resto. Um texto vazio some da página. `lugar`: onde a página fica no documento novo. */
export function preencherLacunas(s: Secao, conteudo: Record<string, unknown>, indice = 0, lugar = indice): Preenchida {
  const lista = achar(s, indice), sobram = Object.keys(conteudo).filter((k) => !lista.some((l) => l.chave === k)), avisos: string[] = [];
  if (sobram.length) throw Error(`A página não tem ${sobram.join(', ')}. Ela tem: ${lista.map((l) => `${l.chave} (${l.exemplo.replace(/\s+/g, ' ').slice(0, 24) || 'vazio'})`).join(', ')}.`);
  const novos = new Map(s.blocos.map((b) => [b.id, b]));
  for (const l of lista) {
    if (!Object.hasOwn(conteudo, l.chave)) continue;
    const valor = conteudo[l.chave], original = s.blocos.find((b) => b.id === l.bloco)!, b = novos.get(l.bloco)!;
    if (valor === l.exemplo) continue;
    if (b.tipo === 'codigo') novos.set(b.id, { ...b, r: b.r.replace(`${l.bruto!.nome} <- ${l.bruto!.codigo}`, () => `${l.bruto!.nome} <- ${escreverDado(l.bruto!, l.chave, valor)}`) });
    else if (b.tipo === 'tabela') novos.set(b.id, preencherTabela(b, l.chave, valor, alturaLivre(s, original), avisos));
    else if (b.tipo === 'imagem') novos.set(b.id, trocarFoto(b, l.chave, valor));
    else {
      // A lista mostra a quebra de linha do exemplo como barra, e a resposta costuma vir do mesmo jeito.
      const cru = String(valor ?? '').trim(), t = l.exemplo.includes('\n') ? cru.replace(/\s+\/\s+/g, '\n') : cru;
      if (b.tipo === 'texto') {
        if (!t) { novos.set(b.id, semLetras(b)); continue; }
        const letra = b.estilo ?? {}, e = espacoDoTexto(s, original, l.exemplo, letra), tamanho = encolher(t, e, letra);
        if (tamanho === null) avisos.push(passou(l, t, e, letra));
        novos.set(b.id, { ...b, html: paraHtml(t), ...(tamanho !== null && tamanho !== letra.tamanho && letra.tamanho && { estilo: { ...b.estilo, tamanho } }) });
      } else if (b.tipo === 'elemento') {
        if (!t && Object.keys(b.campos).length === 1) { novos.set(b.id, semLetras(b)); continue; }
        const letra = letraDaPeca(b), campos = { ...b.campos, [l.campo!]: t };
        if (!letra || (b.modelo !== 'rdarter-etiqueta' && b.modelo !== 'rdarter-manchete')) {
          if (t.length > l.cabem!) avisos.push(`${l.chave}: ${t.length} letras, e cabem cerca de ${l.cabem} letras.`);
          novos.set(b.id, { ...b, campos });
          continue;
        }
        const e = espacoDaPeca(b, l.exemplo, letra), tamanho = encolher(t, e, letra);
        if (tamanho === null) avisos.push(passou(l, t, e, letra));
        novos.set(b.id, { ...b, campos, ...(tamanho !== null && tamanho !== letra.tamanho && { copia: { ...b.copia!, css: b.copia!.css.replace(LETRA_DO_CSS, (f) => f.replace(`${letra.tamanho}px`, `${tamanho}px`)) } }) });
      }
    }
  }
  const blocos = s.blocos.map((b) => novos.get(b.id)!);
  return { secao: numerarPagina({ ...s, blocos }, indice, lugar), avisos, doExemplo: lista.filter((l) => l.exemplo.trim() && l.tipo !== 'foto' && !Object.hasOwn(conteudo, l.chave)).map((l) => l.chave) };
}
const passou = (l: Lacuna, t: string, e: Espaco, letra: Letra) => `${l.chave}: o texto tem ${t.length} letras, e cabem cerca de ${quantasCabem(e, letra)} letras. Mande um mais curto.`;

function preencherTabela(b: Extract<Bloco, { tipo: 'tabela' }>, chave: string, valor: unknown, livre: number, avisos: string[]): Bloco {
  const cruas = Array.isArray(valor) ? valor : String(valor).trim().split('\n'), colunas = b.linhas[0]!.length;
  const linhas = cruas.map((l) => (Array.isArray(l) ? l.map(String) : String(l).split('|')).map((c) => c.trim()));
  const torta = linhas.findIndex((l) => l.length !== colunas);
  if (!linhas.length || torta >= 0) throw Error(`${chave} tem ${colunas} colunas, separadas por |, e a linha ${torta + 1} veio com ${linhas[torta]?.length ?? 0}.`);
  const l = b.estilo ?? {}, altura = (n: number) => n * ((l.tamanho ?? 16) * (l.entrelinha ?? 1.5) + 17) * MM_POR_PX, coluna = molduraDe(b).largura / colunas - 2;
  if (linhas.length > b.linhas.length && altura(linhas.length) > livre) avisos.push(`${chave}: ${linhas.length} linhas, e cabem ${Math.max(b.linhas.length, Math.floor(livre / altura(1)))}, com o cabeçalho.`);
  const compridas = linhas.flat().filter((c) => larguraDoTexto(c, l) > coluna * 1.02 && !b.linhas.flat().some((x) => larguraDoTexto(x, l) >= larguraDoTexto(c, l)));
  if (compridas.length) avisos.push(`${chave}: “${compridas[0]}” quebra em duas linhas. Cabem cerca de ${letrasPorLinha(coluna, l)} letras em cada coluna.`);
  return { ...b, linhas };
}
function trocarFoto(b: Extract<Bloco, { tipo: 'imagem' }>, chave: string, valor: unknown): Bloco {
  const v = String(valor);
  if (Object.hasOwn(IMAGENS_DO_APP, v)) return { ...b, arquivo: imagemDoApp(v), descricao: IMAGENS_DO_APP[v]!.mostra };
  if (/^imagens\/[^/\\]+$/.test(v)) return { ...b, arquivo: v, descricao: '' };
  throw Error(`${chave}: não há a imagem ${v}. Use uma do RDarter (${Object.keys(IMAGENS_DO_APP).join(', ')}) ou o caminho que importar_imagem devolveu.`);
}
