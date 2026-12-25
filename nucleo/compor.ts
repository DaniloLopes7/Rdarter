import type { Bloco, Estilo } from './tipos';
import { CLIMAS, tonsDaPagina, type Clima, type NomeDeClima, type NomeDeTom, type Tom } from './climas';
import { codigoDoGrafico, conferirGrafico, type PedidoDeGrafico } from './graficos-prontos';
import { IMAGENS_DO_APP } from './imagens-do-app';
import { larguraDoTexto, MM_POR_PX, quebrar, type Letra } from './medir-letra';
import { caixa, contorno, fio, foto, letrado, R, tabela } from './modelos/novos/base';
import { luz, paraLch, volta } from './tom';

// ----- O pedido -----
interface Comum { /** De 1 a 12. Sem ela, o RDarter arruma. */ colunas?: number; tom?: NomeDeTom }
export type Parte = Comum & (
  | { tipo: 'titulo'; texto: string; apoio?: string }
  | { tipo: 'texto'; titulo?: string; texto: string }
  | { tipo: 'numero'; valor: string; texto: string }
  | ({ tipo: 'grafico'; titulo?: string } & PedidoDeGrafico)
  | { tipo: 'tabela'; titulo?: string; linhas: (string | string[])[] }
  | { tipo: 'lista'; titulo?: string; itens: string[] }
  | { tipo: 'etapas'; itens: string[] }
  | { tipo: 'citacao'; texto: string; autor?: string }
  | { tipo: 'foto'; nome?: string; texto?: string }
  | { tipo: 'assinatura'; itens: string[] });
type De<T extends Parte['tipo']> = Extract<Parte, { tipo: T }>;
export interface PaginaPedida { clima?: string; /** A cor viva. O resto sai dela. */ cor?: string; fundo?: 'papel' | 'escuro' | 'destaque'; /** Até 3 textos curtos no alto da página. */ cabecalho?: string[]; partes: Parte[] }
export interface Folha { largura: number; altura: number }
export interface Composta { blocos: Bloco[]; /** O que não coube, na ordem. */ sobraram: Parte[] }

/** O que cada parte aceita, com um exemplo. É a lista que a IA lê. */
export const PARTES: Record<Parte['tipo'], { pede: readonly string[]; aceita: readonly string[] }> = {
  titulo: { pede: ['texto'], aceita: ['apoio'] }, texto: { pede: ['texto'], aceita: ['titulo'] }, numero: { pede: ['valor', 'texto'], aceita: [] },
  grafico: { pede: ['desenho', 'nomes', 'valores'], aceita: ['titulo', 'series', 'eixos', 'destaque', 'antes', 'depois'] }, tabela: { pede: ['linhas'], aceita: ['titulo'] },
  lista: { pede: ['itens'], aceita: ['titulo'] }, etapas: { pede: ['itens'], aceita: [] }, citacao: { pede: ['texto'], aceita: ['autor'] }, foto: { pede: [], aceita: ['nome', 'texto'] }, assinatura: { pede: ['itens'], aceita: [] },
};
const TONS: readonly NomeDeTom[] = ['papel', 'cartao', 'destaque', 'escuro'];
const celulas = (l: string | string[]) => (Array.isArray(l) ? l.map(String) : String(l).split('|')).map((c) => c.trim());
const dupla = (item: string): [string, string] => { const [a = '', ...b] = String(item).split('|'); return [a.trim(), b.join('|').trim()]; };
/** Uma IA costuma mandar `{ nome, valor }` ou `[nome, valor]` onde o pedido é "nome | valor". O sentido é o mesmo. */
const emTexto = (v: unknown): string => (Array.isArray(v) ? v.map(String).join(' | ') : v && typeof v === 'object' ? Object.values(v).map(String).join(' | ') : String(v));
function arrumarParte(p: Parte): Parte {
  if (!p || typeof p !== 'object') return p;
  if ('itens' in p && Array.isArray(p.itens)) return { ...p, itens: p.itens.map(emTexto) };
  if (p.tipo === 'tabela' && Array.isArray(p.linhas)) return { ...p, linhas: p.linhas.map((l) => (Array.isArray(l) || typeof l === 'string' ? l : emTexto(l))) };
  return p;
}
/** “310 pessoas” em cada barra vira ruído: uma unidade que é palavra aparece uma vez, no título. */
function unidadeNoTitulo(p: Parte): Parte {
  if (p.tipo !== 'grafico' || !['colunas', 'duplas'].includes(p.desenho) || (p.depois?.trim().length ?? 0) < 5) return p;
  const { depois, ...resto } = p, unidade = depois!.trim(), titulo = p.titulo ?? '';
  return { ...resto, titulo: !titulo ? `Em ${unidade}` : titulo.toLowerCase().includes(unidade.toLowerCase()) ? titulo : `${titulo}, em ${unidade}` };
}
function conferirParte(p: Parte, i: number) {
  const onde = `Parte ${i + 1}`, tipo = (p as { tipo?: string } | null)?.tipo;
  if (!tipo || !Object.hasOwn(PARTES, tipo)) throw Error(`${onde}: não há o tipo ${String(tipo)}. Use: ${Object.keys(PARTES).join(', ')}.`);
  const { pede, aceita } = PARTES[p.tipo], todos = [...pede, ...aceita, 'colunas', 'tom'], sobram = Object.keys(p).filter((k) => k !== 'tipo' && !todos.includes(k)), dados = p as unknown as Record<string, unknown>;
  if (sobram.length) throw Error(`${onde} (${tipo}) não tem ${sobram.join(', ')}. Ela tem: ${todos.join(', ')}.`);
  for (const k of pede) if (dados[k] === undefined || dados[k] === '' || (Array.isArray(dados[k]) && !(dados[k] as unknown[]).length)) throw Error(`${onde} (${tipo}): falta ${k}.`);
  for (const k of ['itens', 'linhas']) if (pede.includes(k) && !Array.isArray(dados[k])) throw Error(`${onde} (${tipo}): ${k} é uma lista, com um texto para cada linha.`);
  if (p.tom !== undefined && !TONS.includes(p.tom)) throw Error(`${onde}: não há o tom ${String(p.tom)}. Use: ${TONS.join(', ')}.`);
  if (p.tipo === 'grafico') conferirGrafico(p);
  if (p.tipo === 'tabela') { const n = celulas(p.linhas[0]!).length, torta = p.linhas.findIndex((l) => celulas(l).length !== n); if (torta >= 0) throw Error(`${onde} (tabela): a linha 1 tem ${n} colunas, e a linha ${torta + 1} tem ${celulas(p.linhas[torta]!).length}. Separe as colunas com |.`); }
  if (p.tipo === 'foto' && p.nome !== undefined && !Object.hasOwn(IMAGENS_DO_APP, p.nome) && !/^imagens\/[^/\\]+$/.test(p.nome)) throw Error(`${onde}: não há a imagem ${p.nome}. Use uma do RDarter (${Object.keys(IMAGENS_DO_APP).join(', ')}) ou o caminho que importar_imagem devolveu.`);
}

/** Uma imagem que combina com a cor: do mesmo matiz, ou sem cor nenhuma. */
export function imagemPara(cor: string, escura: boolean, vez = 0): string {
  const [, forca, h] = paraLch(cor), todas = Object.entries(IMAGENS_DO_APP);
  const irmas = todas.filter(([n, i]) => i.matiz !== undefined && !/^(garagem|costa|luz)/.test(n) && forca > 0.05 && volta(i.matiz, h) < 28), neutras = todas.filter(([n, i]) => i.matiz === undefined && (i.tom === 'escura') === escura && /^(aneis|esfera|discos|ondas|fachada|escada|varandas|torre)/.test(n));
  // A esfera branca é bonita pequena, e vazia demais em um cartão grande: fica para o fim.
  const lista = [...irmas, ...neutras.sort(([a], [b]) => Number(a === 'esfera-branca') - Number(b === 'esfera-branca'))];
  return lista[vez % lista.length]![0];
}

// ----- A arrumação -----
interface Celula { colunas: number; partes: Parte[] }
type Linha = Celula[];
const so = (colunas: number, ...partes: Parte[]): Celula => ({ colunas, partes });
/** Divide partes pequenas em linhas de larguras alternadas, para a página não virar uma grade igual. */
function emLinhas(s: Parte[], deitada: boolean): Linha[] {
  if (!s.length) return [];
  if (deitada) return s.length <= 4 ? [s.map((p) => so(12 / s.length, p))] : [...emLinhas(s.slice(0, Math.ceil(s.length / 2)), true), ...emLinhas(s.slice(Math.ceil(s.length / 2)), true)];
  const linhas: Linha[] = [], fila = [...s];
  if (fila.length === 3 && fila.every((p) => p.tipo === 'numero')) return [fila.map((p) => so(4, p))];
  if (fila.length % 2) linhas.push([so(12, fila.shift()!)]);
  for (let i = 0; fila.length; i++) { const [a, b] = fila.splice(0, 2); linhas.push(i % 2 ? [so(5, a!), so(7, b!)] : [so(7, a!), so(5, b!)]); }
  return linhas;
}
function arrumar(partes: Parte[], deitada: boolean, vez: number): Linha[] {
  if (partes.some((p) => p.colunas)) {
    const linhas: Linha[] = [];
    let soma = 13;
    for (const p of partes) { const c = Math.min(12, Math.max(2, Math.round(p.colunas ?? 12))); if (soma + c > 12) { linhas.push([]); soma = 0; } linhas.at(-1)!.push(so(c, p)); soma += c; }
    for (const l of linhas) { const total = l.reduce((n, c) => n + c.colunas, 0); for (const c of l) c.colunas *= 12 / total; }
    return linhas;
  }
  const inteiras: Parte[] = partes.filter((p) => p.tipo === 'etapas' || p.tipo === 'assinatura'), g = partes.filter((p, _, l) => p.tipo === 'grafico' || p.tipo === 'foto' || (p.tipo === 'tabela' && !(deitada && p.linhas.length <= 6 && l.some((o) => o.tipo === 'grafico' || o.tipo === 'foto')))), s = partes.filter((p) => !inteiras.includes(p) && !g.includes(p));
  const vira = vez % 2 === 1, primeira = partes[0] === inteiras[0] && partes.length > inteiras.length && inteiras[0]?.tipo === 'etapas' ? 1 : 0;
  const comeco: Linha[] = inteiras.slice(0, primeira).map((p) => [so(12, p)]), fim: Linha[] = inteiras.slice(primeira).map((p) => [so(12, p)]);
  const lado = (a: Celula, b: Celula): Linha => (vira ? [b, a] : [a, b]);
  let linhas: Linha[];
  if (!g.length) linhas = emLinhas(s, deitada);
  else if (deitada) {
    const pilhas = (n: number) => { const c: Celula[] = [], larg = 12 - g.slice(0, 2).length * n, resto = [...s], quantas = resto.length > 2 && larg >= 6 ? 2 : 1; for (let i = 0; i < quantas; i++) { const usa = resto.splice(0, Math.ceil(resto.length / (quantas - i))); if (usa.length) c.push(so(larg / quantas, ...usa)); } return c; };
    if (g.length === 1) linhas = s.length ? [vira ? [...pilhas(s.length > 2 ? 6 : 8), so(s.length > 2 ? 6 : 8, g[0]!)] : [so(s.length > 2 ? 6 : 8, g[0]!), ...pilhas(s.length > 2 ? 6 : 8)]] : [[so(12, g[0]!)]];
    else linhas = [[...g.slice(0, 2).map((p) => so(s.length ? 4.5 : 6, p)), ...(s.length ? pilhas(4.5) : [])], ...emLinhas(g.slice(2), true)];
  } else if (g.length === 1) {
    const [a] = g as [Parte], alta = a.tipo === 'foto';
    if (!s.length) linhas = [[so(12, a)]];
    else if (s.length === 1) linhas = alta && s[0]!.tipo !== 'numero' ? [lado(so(7, a), so(5, s[0]!))] : [[so(12, a)], [so(12, s[0]!)]];
    else if (s.length === 2) linhas = alta || vira ? [lado(so(7, a), so(5, ...s))] : [[so(12, a)], [so(7, s[0]!), so(5, s[1]!)]];
    else if (s.length === 3) linhas = s.every((p) => p.tipo === 'numero') || s.every((p) => p.tipo !== 'numero') ? [[so(12, a)], s.map((p) => so(4, p))] : [lado(so(7, a), so(5, s[0]!, s[1]!)), [so(12, s[2]!)]];
    else linhas = [lado(so(7, a), so(5, s[0]!, s[1]!)), ...emLinhas(s.slice(2), false)];
  } else {
    linhas = [];
    const fila = [...s];
    for (const [i, p] of g.entries()) {
      const quantas = Math.min(fila.length, Math.max(fila.length > g.length - i ? 2 : 1, Math.floor(fila.length / (g.length - i)))), usa = fila.splice(0, Math.min(3, quantas));
      const par = usa.length ? [so(7, p), so(5, ...usa)] : [so(12, p)];
      linhas.push((i + vez) % 2 ? par.reverse() : par);
    }
    linhas.push(...emLinhas(fila, false));
  }
  return [...comeco, ...linhas, ...fim];
}

// ----- Medidas -----
const MARGEM = 8, VAO = 3, MM = MM_POR_PX;
/** Texto à direita sem um órfão na última linha. */
const semOrfao = (t: string, larguras: number[], l: Letra) => larguras.find((w) => { const q = quebrar(t, w, l); return q.length === 1 || larguraDoTexto(q.at(-1)!, l) > w * 0.35; }) ?? larguras[0]!;
const alturaDe = (t: string, w: number, l: Letra) => quebrar(t, w, l).length * l.tamanho! * l.entrelinha! * MM;
/** O maior tamanho, entre dois, em que o texto cabe na área. */
function maiorQueCabe(t: string, w: number, h: number, l: Letra, menor: number, maior: number): number {
  for (let n = maior; n > menor; n -= Math.max(0.5, n * 0.02)) { const e = { ...l, tamanho: n }, linhas = quebrar(t, w, e); if (linhas.every((x) => larguraDoTexto(x, e) <= w) && linhas.length * n * l.entrelinha! * MM <= h) return Math.floor(n * 2) / 2; }
  return menor;
}
/** Quebra o título onde ele fica maior: as linhas saem com larguras parecidas. */
function tituloGrande(t: string, w: number, h: number, l: Letra, maior: number): { texto: string; tamanho: number; altura: number } {
  const cem = { ...l, tamanho: 100 }, largura = (x: string) => larguraDoTexto(x, cem) * 1.015, palavras = t.split(/\s+/).filter(Boolean), opcoes: string[][] = [];
  if (t.includes('\n')) opcoes.push(t.split('\n').map((x) => x.trim()));
  else for (let k = 1; k <= Math.min(6, palavras.length); k++) {
    // A menor largura em que o texto cabe em k linhas.
    let a = 0, b = largura(palavras.join(' ')) + 1, melhor = [palavras.join(' ')];
    for (let i = 0; i < 18; i++) { const c = (a + b) / 2, q = quebrar(palavras.join(' '), c / 1.015, cem); if (q.length <= k && q.every((x) => largura(x) <= c)) { b = c; melhor = q; } else a = c; }
    if (melhor.length === k) opcoes.push(melhor);
  }
  // Uma linha com uma palavra curta sozinha só vale se o título crescer muito.
  const peso = (linhas: string[]) => (linhas.length > 1 && Math.min(...linhas.map(largura)) < Math.max(...linhas.map(largura)) * 0.36 ? 0.62 : 1);
  let escolha = { texto: palavras.join(' '), tamanho: 0, altura: 0 };
  for (const o of opcoes) { const tamanho = Math.floor(Math.min(maior, w / Math.max(...o.map(largura)) * 100, h / (o.length * l.entrelinha! * MM))); if (peso(o) * tamanho > peso(escolha.texto.split('\n')) * escolha.tamanho * 1.04) escolha = { texto: o.join('\n'), tamanho, altura: o.length * tamanho * l.entrelinha! * MM }; }
  return escolha;
}

export function comporPagina(pedido: PaginaPedida, folha: Folha, { numero, vez = 0 }: { numero?: number; vez?: number } = {}): Composta {
  const nome = pedido.clima ?? 'impacto';
  if (!Object.hasOwn(CLIMAS, nome)) throw Error(`Não há o clima ${nome}. Use: ${Object.keys(CLIMAS).join(', ')}.`);
  if (!Array.isArray(pedido.partes)) throw Error('Falta partes, a lista do que vai na página.');
  if (pedido.cor !== undefined && !/^#[\da-f]{6}$/i.test(pedido.cor)) throw Error(`A cor ${String(pedido.cor)} não serve. Mande no formato #1f5eff.`);
  pedido = { ...pedido, partes: pedido.partes.map(arrumarParte) };
  pedido.partes.forEach(conferirParte);
  pedido = { ...pedido, partes: pedido.partes.map(unidadeNoTitulo) };
  const c: Clima = CLIMAS[nome as NomeDeClima], tons = tonsDaPagina(c, pedido.cor, pedido.fundo ?? 'papel'), deitada = folha.largura > folha.altura;
  // Sem cartão em volta, duas colunas precisam de mais ar entre elas.
  const LADO = c.cartao === 'fio' ? 7 : VAO;
  let W = folha.largura - 2 * MARGEM;
  const letraDoTitulo = (tamanho: number): Letra => ({ ...c.titulo, tamanho }), alta = (t: string) => (c.caixaAlta ? t.toUpperCase() : t), junto = (t: string) => alta(String(t)).replaceAll(' ', '\u00a0');
  const T = letrado(c.titulo.fonte), t = letrado(c.texto), rot = letrado(c.rotulo), blocos: Bloco[] = [caixa(tons.papel.fundo, 0, 0, folha.largura, folha.altura)];
  const corpo = (tamanho: number, entrelinha = 1.45): Letra => ({ fonte: c.texto, tamanho, entrelinha }), cabeca = (tamanho = 18): Letra & Estilo => ({ fonte: c.texto, tamanho, entrelinha: 1.2, peso: 600, espacamento: -0.02 });
  /** Um texto na página. A caixa tem uma folga, porque a conta da largura não é a da tela. */
  const por = (desenhar: typeof t, texto: string, x: number, y: number, w: number, l: Letra & Estilo, cor: string, mais: Estilo = {}) => { const { fonte: _, tamanho, ...e } = l; blocos.push(desenhar(texto, x, y, w, tamanho!, cor, { ...e, ...mais })); };

  const alto = (pedido.cabecalho ?? []).slice(0, 3).map(String), temAlto = alto.length > 0 || numero !== undefined;
  let comeco = temAlto ? 20 : 10;
  const fundo = folha.altura - MARGEM;

  let fotos = vez;
  // ----- A menor altura de cada parte, e quanto ela gosta de crescer -----
  const pad = (w: number, tom: NomeDeTom) => (c.cartao === 'fio' && tom === 'papel' ? { x: 0, y: 3.6 } : { x: w < 46 ? 4.6 : 6, y: w < 46 ? 4.8 : 5.6 });
  const comTitulo = (titulo: string | undefined, w: number) => (titulo ? alturaDe(titulo, w, cabeca()) + 2.4 : 0);
  const menorAltura = (p: Parte, w: number, tom: NomeDeTom): number => {
    const { x, y } = pad(w, tom), u = w - 2 * x;
    switch (p.tipo) {
      case 'numero': return 2 * y + 11 + alturaDe(p.texto, u, corpo(13)) + 2.5;
      case 'texto': return 2 * y + comTitulo(p.titulo, u) + alturaDe(p.texto, u, corpo(12.5));
      case 'citacao': return 2 * y + alturaDe(p.texto, u, { ...c.titulo, tamanho: 18, entrelinha: 1.18, espacamento: -0.02 }) + (p.autor ? 8 : 0);
      case 'lista': return 2 * y + comTitulo(p.titulo, u) + daLista(p, u, 12.5).reduce((n, i) => n + i.h, 0);
      case 'tabela': return 2 * y + comTitulo(p.titulo, u) + p.linhas.length * (11.5 * 1.5 + 17) * MM + 1;
      case 'etapas': return emColunas(p, w) ? Math.max(...p.itens.map((i) => { const v = passoLargura(p, w) - 10; return 11 + alturaDe(dupla(i)[0], v, cabeca(16)) + alturaDe(dupla(i)[1], v, corpo(12)) + 14; })) : p.itens.reduce((n, i) => n + Math.max(alturaDe(dupla(i)[1], w * 0.5, corpo(12.5)), alturaDe(dupla(i)[0], w * 0.3, cabeca(16))) + 8, 0);
      case 'assinatura': return 34;
      case 'foto': return deitada ? 44 : 56;
      case 'grafico': return 2 * y + comTitulo(p.titulo, u) + (p.desenho === 'barras' || p.desenho === 'cronograma' ? Math.max(34, p.nomes.length * 6.6 + 8) : p.desenho === 'calor' ? Math.max(34, (p.series?.length ?? 4) * 7 + 8) : (p.desenho === 'rosca' || p.desenho === 'malha') && u < 90 ? 36 + p.nomes.length * 6.6 : 42);
      case 'titulo': return 0;
    }
  };
  /** Cada item da lista: o valor curto fica à direita; a explicação comprida desce para baixo do nome. */
  function daLista(p: De<'lista'>, u: number, tamanho: number) {
    const l = corpo(tamanho, 1.4), pares = p.itens.map(dupla), largo = (v: string) => larguraDoTexto(v, { ...l, peso: 600 }) * 1.06 + 1, desce = pares.some(([, v]) => v && largo(v) > u * 0.4);
    return pares.map(([nome, valor]) => { const lv = desce ? u : valor ? largo(valor) : 0, ln = desce || !valor ? u : u - lv - 3, hn = alturaDe(nome, ln, { ...l, ...(desce && { peso: 600 }) }), hv = desce && valor ? alturaDe(valor, u, l) + 0.6 : 0; return { nome, valor, desce, lv, ln, hn, h: hn + hv + 3.2 }; });
  }
  const passoLargura = (p: De<'etapas'>, w: number) => (w - LADO * (p.itens.length - 1)) / p.itens.length, emColunas = (p: De<'etapas'>, w: number) => passoLargura(p, w) >= 42;
  const FOLGA: Record<Parte['tipo'], number> = { grafico: 5, foto: 5, etapas: 1, numero: 1.1, citacao: 1.2, texto: 0.7, lista: 0.8, tabela: 0.35, assinatura: 0.15, titulo: 0 };

  /** Quanto cada parte ocupa quando está à vontade, em vezes a menor altura. */
  const COMODO: Record<Parte['tipo'], number> = { grafico: 2, foto: 2, etapas: 1.6, numero: 1.7, citacao: 1.8, texto: 1.5, lista: 1.8, tabela: 1.25, assinatura: 1, titulo: 0 };

  // ----- O tom de cada parte: uma só na cor viva, e um contraste forte por página -----
  function escolherTons(partes: Parte[]): Map<Parte, NomeDeTom> {
    const usados = new Set(partes.map((p) => p.tom)), mapa = new Map<Parte, NomeDeTom>(), cheio = c.cartao === 'cheio', livre = (x: NomeDeTom) => !usados.has(x) && !!usados.add(x);
    if (partes.some((p) => p.tipo === 'grafico' && !p.tom) && c.grafico === 'escuro') usados.add('escuro');
    for (const p of partes) mapa.set(p, p.tom ?? (p.tipo === 'grafico' ? c.grafico : p.tipo === 'numero' && (cheio || c.cartao === 'contorno' || !c.matiz) && livre('destaque') ? 'destaque' : p.tipo === 'numero' && cheio && livre('escuro') ? 'escuro' : p.tipo === 'citacao' ? (livre('escuro') ? 'escuro' : cheio && livre('destaque') ? 'destaque' : cheio ? 'cartao' : 'papel') : p.tipo === 'assinatura' ? 'papel' : cheio ? 'cartao' : 'papel'));
    return mapa;
  }

  // ----- Encaixar: primeiro o título encolhe; se não bastar, a última parte fica para outra página -----
  const titulo = pedido.partes.find((p): p is De<'titulo'> => p.tipo === 'titulo'), resto = pedido.partes.filter((p) => p !== titulo), larg = (n: number) => (W + LADO) * n / 12 - LADO;
  const capa = resto.length <= 4 && resto.some((p) => p.tipo === 'foto'), daCapa = c.sangra && capa && titulo && (numero ?? 1) === 1 && resto.every((p) => !p.colunas && ['foto', 'numero', 'texto', 'citacao', 'lista'].includes(p.tipo)) && resto.filter((p) => p.tipo === 'foto').length === 1 ? resto.find((p): p is De<'foto'> => p.tipo === 'foto') : undefined, todas = resto.filter((p) => p !== daCapa);
  if (daCapa && deitada) W = folha.largura * 0.55 - 2 * MARGEM;
  const parcela = !resto.length ? 0.72 : daCapa ? (deitada ? 0.46 : 0.3) : capa ? (deitada ? 0.4 : 0.36) : todas.length <= 2 ? 0.32 : deitada ? 0.27 : 0.25;
  let partes = todas, linhas: Linha[] = [], minimos: number[] = [], topo = comeco, tom = new Map<Parte, NomeDeTom>(), cabe = false, grande: ReturnType<typeof tituloGrande> | undefined, apoio: { x: number; y: number; w: number; tamanho: number } | undefined;
  for (;; partes = partes.slice(0, -1)) {
    tom = escolherTons(partes);
    linhas = daCapa ? (partes.length ? [partes.map((p) => so(12 / partes.length, p))] : []) : arrumar(partes, deitada, vez);
    minimos = linhas.map((l) => Math.max(...l.map((k) => k.partes.reduce((n, p) => n + menorAltura(p, larg(k.colunas), tom.get(p)!) + VAO, -VAO))));
    const precisa = minimos.reduce((n, h) => n + h + VAO, -VAO);
    for (const f of [1, 0.8, 0.62, 0.46, 0.34]) {
      topo = comeco;
      if (titulo) {
        const v = alta(String(titulo.texto)), extra = titulo.apoio ? String(titulo.apoio) : '';
        grande = tituloGrande(v, W - 2, (folha.altura - comeco) * parcela * f, letraDoTitulo(100), c.maior);
        // Um título não fica menor que isto: as letras dele têm de mandar na página.
        if (grande.tamanho < 30) { const tamanho = 30; grande = { texto: v, tamanho, altura: alturaDe(v, W - 2, letraDoTitulo(tamanho)) }; }
        topo += grande.altura + Math.max(4, grande.tamanho * 0.055);
        if (extra) {
          const usado = Math.max(...grande.texto.split('\n').map((x) => larguraDoTexto(x, letraDoTitulo(grande!.tamanho)))), sobra = W - usado - 10, tamanho = todas.length <= 3 ? 17 : 15, h = (w: number) => alturaDe(extra, w, corpo(tamanho));
          if (sobra >= 46 && h(sobra) <= grande.altura - 3) apoio = { x: MARGEM + W - sobra, y: comeco + 3.5, w: sobra, tamanho };
          else { const w = Math.min(W - 2, semOrfao(extra, [deitada ? 170 : 134, 156, 118, W - 2], corpo(tamanho))); apoio = { x: MARGEM + 1, y: topo, w, tamanho }; topo += h(w) + 5; }
        }
      }
      cabe = precisa <= fundo - topo;
      if (cabe || !titulo) break;
    }
    if (cabe || !partes.length) break;
  }
  // Pouca coisa para muita folha: uma foto ocupa o que seria cartão vazio.
  if (titulo && partes.length && partes.length === todas.length && !resto.some((p) => p.tipo === 'foto' || p.tipo === 'grafico')) {
    const comodo = linhas.reduce((n, l) => n + VAO + Math.max(...l.map((k) => k.partes.reduce((m, p) => m + menorAltura(p, larg(k.colunas), tom.get(p)!) * COMODO[p.tipo], 0))), -VAO);
    if (comodo < (fundo - topo) * 0.62) {
      const foto: Parte = { tipo: 'foto', ...(todas.some((p) => p.colunas) && { colunas: 12 }) }, com = comporPagina({ ...pedido, partes: [titulo, ...(todas.some((p) => p.tipo === 'tabela') ? [...todas, foto] : [foto, ...todas])] }, folha, { ...(numero !== undefined && { numero }), vez });
      if (!com.sobraram.length) return com;
    }
  }
  // A foto da capa fica com toda a altura que sobra, e o resto desce.
  const foraDaCapa = daCapa && !deitada ? fundo - topo - minimos.reduce((n, h) => n + h + VAO + 10, -VAO) : 0;
  if (daCapa) {
    const [x, h] = deitada ? [Math.round(folha.largura * 0.55), folha.altura] : [0, Math.max(40, foraDaCapa)];
    blocos.push(imagem(daCapa, x, 0, folha.largura - x, h, 0));
    if (!deitada) { comeco += h; topo += h; if (apoio) apoio.y += h; }
  }
  // O alto da página.
  if (temAlto) {
    const l = { fonte: c.rotulo, tamanho: 11.5, entrelinha: 1.45 }, p = tons.papel, onde = [0, 0.4, 0.68], linha = comeco - 11.4;
    alto.forEach((x, i) => por(rot, x, MARGEM + 1 + W * onde[i]!, linha, W * 0.27, l, i ? p.fraco : p.tinta, i ? {} : { peso: 600 }));
    if (numero !== undefined) por(rot, String(numero), MARGEM + W - 21, linha, 20, l, p.tinta, { peso: 600, alinhamento: 'right' });
    if (c.cartao !== 'cheio') blocos.push(fio(p.linha, MARGEM, comeco - 3.6, W, 0.3));
  }
  if (titulo && grande) {
    por(T, grande.texto, MARGEM + 1 - grande.tamanho * 0.012, comeco, W + 2, letraDoTitulo(grande.tamanho), tons.papel.tinta);
    if (apoio) por(t, String(titulo.apoio), apoio.x, apoio.y, apoio.w, corpo(apoio.tamanho), tons.papel.fraco);
  }

  // ----- Repartir a sobra e desenhar -----
  const dividir = (min: number[], folgas: number[], total: number) => { const resto = total - min.reduce((a, b) => a + b, 0) - VAO * (min.length - 1), soma = folgas.reduce((a, b) => a + b, 0) || 1; return min.map((m, i) => m + Math.max(0, resto) * folgas[i]! / soma); };
  const folgaDa = (l: Linha) => Math.max(...l.map((k) => Math.max(...k.partes.map((p) => FOLGA[p.tipo])))), alturas = dividir(minimos, linhas.map(folgaDa), fundo - topo);
  const caixas: { p: Parte; x: number; y: number; w: number; h: number; tom: NomeDeTom; linha: number }[] = [];
  let y = topo;
  for (const [i, l] of linhas.entries()) {
    let x = MARGEM;
    for (const k of l) {
      const w = larg(k.colunas), hs = dividir(k.partes.map((p) => menorAltura(p, w, tom.get(p)!)), k.partes.map((p) => FOLGA[p.tipo]), alturas[i]!);
      let yy = y;
      k.partes.forEach((p, j) => { caixas.push({ p, x, y: yy, w, h: hs[j]!, tom: tom.get(p)!, linha: i }); yy += hs[j]! + VAO; });
      x += w + LADO;
    }
    y += alturas[i]! + VAO;
  }
  /** Números vizinhos têm o mesmo tamanho. */
  const deitado = (b: (typeof caixas)[number]) => b.w > 130 && b.h < 74;
  const tamanhoDoNumero = (b: (typeof caixas)[number]) => { const p = b.p as De<'numero'>, m = pad(b.w, b.tom), u = b.w - 2 * m.x; return deitado(b) ? maiorQueCabe(junto(p.valor), u * 0.56, b.h - 2 * m.y, letraDoTitulo(1), 26, Math.min(200, c.maior)) : maiorQueCabe(junto(p.valor), u, b.h - 2 * m.y - alturaDe(p.texto, u, corpo(13)) - 2, letraDoTitulo(1), 22, Math.min(b.w > 100 ? 260 : 210, c.maior * 1.2)); };
  const numeros = caixas.filter((b) => b.p.tipo === 'numero'), tamanhos = new Map(numeros.map((b) => [b, Math.min(...numeros.filter((o) => Math.abs(o.w - b.w) < 1 && deitado(o) === deitado(b)).map(tamanhoDoNumero))]));

  function moldura(x: number, yy: number, w: number, h: number, nomeDoTom: NomeDeTom): Tom {
    const k = tons[nomeDoTom];
    if (nomeDoTom !== 'papel' || c.cartao === 'cheio') { if (nomeDoTom !== 'papel') blocos.push(caixa(k.fundo, x, yy, w, h, Math.min(c.cantos, 60))); }
    else if (c.cartao === 'contorno') blocos.push(contorno(k.linha, x, yy, w, h, c.cantos, 1));
    else blocos.push(fio(k.tinta, x, yy, w, c.matiz ? 0.3 : 0.6));
    return k;
  }
  const etiqueta = (titulo: string | undefined, x: number, yy: number, w: number, cor: string) => { if (!titulo) return 0; por(t, titulo, x, yy, w, cabeca(), cor); return comTitulo(titulo, w); };
  const raio = c.cantos > 20 ? 2.2 : c.cantos > 10 ? 1.5 : c.cantos ? 0.4 : 0;
  function imagem(p: De<'foto'>, x: number, yy: number, w: number, h: number, cantos: number): Bloco {
    const n = p.nome ?? (c.imagens ? c.imagens[fotos % c.imagens.length]! : imagemPara(pedido.cor ?? c.destaque, luz(tons.papel.fundo) < 0.3 || c.grafico === 'escuro', fotos)), nossa = Object.hasOwn(IMAGENS_DO_APP, n), f = foto(nossa ? n : 'x', x, yy, w, h, nossa ? IMAGENS_DO_APP[n]!.mostra : '', cantos);
    fotos++;
    return nossa ? f : { ...f, arquivo: n } as Bloco;
  }
  for (const b of caixas) {
    const { p, x, w, h } = b, m = pad(w, b.tom), u = w - 2 * m.x, xx = x + m.x;
    if (p.tipo === 'foto') {
      blocos.push(imagem(p, x, b.y, w, h, Math.min(60, c.cantos)));
      if (p.texto) { const l = corpo(13.5, 1.4), lw = Math.min(w - 8, 74), lh = alturaDe(p.texto, lw - 9, l) + 8; if (lh < h - 8) { blocos.push(caixa(tons.papel.fundo, x + 4, b.y + h - lh - 4, lw, lh, Math.max(0, c.cantos - 8))); por(t, p.texto, x + 8.5, b.y + h - lh, lw - 9, l, tons.papel.tinta); } }
      continue;
    }
    if (p.tipo === 'etapas') { desenharEtapas(p, x, b.y, w, h); continue; }
    if (p.tipo === 'assinatura') {
      const n = p.itens.length, v = (w - 8 * (n - 1)) / n;
      p.itens.forEach((i, j) => { const [quem, cargo] = dupla(i), a = x + j * (v + 8), pe = b.y + h - 14; blocos.push(fio(tons.papel.tinta, a, pe, v, 0.3)); por(t, quem, a, pe + 2, v, { ...corpo(12.5), peso: 600 }, tons.papel.tinta); por(t, cargo || 'Nome, cargo e data', a, pe + 7.4, v, corpo(12), tons.papel.fraco); });
      continue;
    }
    if (p.tipo === 'titulo') continue;
    const k = moldura(x, b.y, w, h, b.tom), yy = b.y + m.y, util = h - 2 * m.y;
    if (p.tipo === 'numero') {
      const tamanho = tamanhos.get(b)!, cor = b.tom === 'papel' || b.tom === 'escuro' ? k.viva : k.tinta;
      if (deitado(b)) { const l = corpo(16, 1.4), lw = u * 0.36, lh = alturaDe(p.texto, lw, l); por(T, junto(p.valor), xx - tamanho * 0.012, b.y + (h - tamanho * c.titulo.entrelinha! * MM) / 2, u * 0.62, letraDoTitulo(tamanho), cor); por(t, p.texto, xx + u * 0.64, b.y + (h - lh) / 2, lw, l, k.tinta); }
      else { const l = corpo(maiorQueCabe(p.texto, u, util - tamanho * c.titulo.entrelinha! * MM - 2, corpo(1, 1.4), 12.5, w > 100 ? 18 : 14.5), 1.4); por(T, junto(p.valor), xx - tamanho * 0.012, yy, u + 2, letraDoTitulo(tamanho), cor); por(t, p.texto, xx, yy + util - alturaDe(p.texto, u, l), u, l, b.tom === 'destaque' ? k.tinta : k.fraco); }
    } else if (p.tipo === 'texto') {
      const cima = etiqueta(p.titulo, xx, yy, u, k.tinta), l = corpo(maiorQueCabe(p.texto, u, util - cima, corpo(1), 12.5, w > 120 ? 24 : 17)), lh = alturaDe(p.texto, u, l);
      por(t, p.texto, xx, util - cima > lh * 1.5 && p.titulo ? yy + util - lh : yy + cima, u, l, p.titulo ? k.fraco : k.tinta);
    } else if (p.tipo === 'citacao') {
      const base: Letra & Estilo = { ...c.titulo, entrelinha: 1.18, espacamento: Math.max(-0.035, c.titulo.espacamento!) }, tamanho = maiorQueCabe(p.texto, u, util - (p.autor ? 8 : 0), base, 18, w > 100 ? 56 : 42);
      por(T, p.texto, xx, yy, u, { ...base, tamanho }, k.tinta);
      if (p.autor) por(t, p.autor, xx, yy + util - 5, u, corpo(12.5), k.fraco);
    } else if (p.tipo === 'lista') {
      const cima = etiqueta(p.titulo, xx, yy, u, k.tinta), area = util - cima, soma = (n: number) => daLista(p, u, n).reduce((a, i) => a + i.h, 0), ideal = area / p.itens.length > 13 ? (w > 110 ? 18 : 14.5) : w > 110 ? 14.5 : 12.5, tamanho = [ideal, 14.5, 12.5].find((n) => n <= ideal && soma(n) <= area) ?? 12.5, l = corpo(tamanho, 1.4), itens = daLista(p, u, tamanho), sobra = area - itens.reduce((a, i) => a + i.h, 0), cada = Math.min(14, Math.max(0, sobra) / itens.length);
      let q = yy + util - itens.reduce((a, i) => a + i.h, 0) - cada * itens.length;
      for (const i of itens) {
        const altura = i.h + cada, meio = q + (cada + 3.2) / 2;
        blocos.push(fio(k.linha, xx, q, u, 0.25));
        por(t, i.nome, xx, meio, i.ln, i.desce ? { ...l, peso: 600 } : l, k.tinta);
        if (i.valor) por(t, i.valor, i.desce ? xx : xx + u - i.lv, i.desce ? meio + i.hn + 0.6 : meio, i.lv, l, k.fraco, i.desce ? {} : { alinhamento: 'right' });
        q += altura;
      }
    } else if (p.tipo === 'tabela') {
      const cima = etiqueta(p.titulo, xx, yy, u, k.tinta), ls = p.linhas.map(celulas), coluna = u / ls[0]!.length - 2, porAltura = ((util - cima) / MM / ls.length - 17) / 1.5;
      let tamanho = Math.min(w > 110 ? 17 : 15, porAltura);
      while (tamanho > 10.5 && ls.flat().some((x) => larguraDoTexto(x, { fonte: c.texto, tamanho, peso: 600 }) > coluna)) tamanho -= 0.5;
      blocos.push(tabela(ls, xx, yy + cima, u, k.tinta, Math.max(10.5, Math.floor(tamanho * 2) / 2), c.texto));
    } else {
      const cima = etiqueta(p.titulo, xx, yy, u, k.tinta), cores = { fundo: k.fundo, tinta: k.tinta, fraco: k.fraco, destaque: k.viva, apoio: k.apoio, sobreDestaque: tons.destaque.tinta };
      blocos.push(R(codigoDoGrafico(p, cores, raio), xx, yy + cima + (p.titulo ? 1 : 0), u, util - cima - (p.titulo ? 1 : 0)));
    }
  }
  function desenharEtapas(p: De<'etapas'>, x: number, y0: number, w: number, h: number) {
    const n = p.itens.length, livre = !caixas.some((b) => b.tom === 'destaque');
    if (emColunas(p, w)) {
      const v = passoLargura(p, w), folgada = h > 84 && v > 56, cabe = cabeca(folgada ? 23 : 17), corre = corpo(folgada ? 14 : 12), numeral = Math.min(folgada ? 130 : 76, (h - 42) / MM);
      p.itens.forEach((i, j) => {
        const [a, texto] = dupla(i), cheio = c.cartao === 'cheio', q: NomeDeTom = cheio ? (j === 0 && livre ? 'destaque' : j === n - 1 && n > 2 ? 'escuro' : 'cartao') : 'papel', xi = x + j * (v + LADO), k = moldura(xi, y0, v, h, q), m = pad(v, q), u = v - 2 * Math.max(m.x, cheio ? 0 : 0) - (m.x ? 0 : 2), ha = alturaDe(a, u, cabe);
        por(t, a, xi + m.x, y0 + m.y, u, cabe, k.tinta); if (texto) por(t, texto, xi + m.x, y0 + m.y + ha + 1.8, u, corre, q === 'destaque' ? k.tinta : k.fraco);
        const usado = m.y + ha + 1.8 + (texto ? alturaDe(texto, u, corre) : 0), tamanho = Math.min(numeral, (h - usado - m.y - 3) / MM); if (tamanho >= 24) por(T, String(j + 1).padStart(2, '0'), xi + m.x - 0.4, y0 + h - m.y - tamanho * c.titulo.entrelinha! * MM + 1, u, letraDoTitulo(Math.floor(tamanho)), k.tinta);
      });
    } else {
      const k = tons.papel, cada = h / n;
      p.itens.forEach((i, j) => { const [a, texto] = dupla(i), yy = y0 + j * cada; blocos.push(fio(j ? k.linha : k.tinta, x, yy, w, 0.3)); por(rot, String(j + 1).padStart(2, '0'), x, yy + 3.4, 12, corpo(12.5), k.fraco); por(t, a, x + w * 0.1, yy + 3, w * 0.32, cabeca(17), k.tinta); if (texto) por(t, texto, x + w * 0.46, yy + 3.2, w * 0.54, corpo(12.5), k.fraco); });
    }
  }
  return { blocos, sobraram: todas.slice(partes.length) };
}
