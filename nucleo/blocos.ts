import type { Bloco, BlocoCodigo, BlocoItem, Estilo, Pagina, Projeto, Elemento, UsoDoElemento } from './tipos';
export const ESTILO_PADRAO: Required<
  Pick<Estilo, 'tema' | 'fonte' | 'tamanho' | 'entrelinha' | 'alinhamento' | 'recuo' | 'tamanhoCodigo'>
> = {
  tema: 'branco',
  fonte: 'Times New Roman',
  tamanho: 17,
  entrelinha: 1.45,
  alinhamento: 'left',
  recuo: 0,
  tamanhoCodigo: 14,
};
export const PAGINA_PADRAO: Pagina = {
  tamanho: 'A4',
  orientacao: 'retrato',
  margemVertical: 20,
  margemLateral: 18,
  rodape: { numero: true, titulo: true, data: false },
};
/** Só faz sentido com posição na folha. */
export const soLivre = (tipo: unknown) => tipo === 'forma';
/** O elemento que o bloco usa: o próprio bloco ou a caixa em volta do código. */
export const usoDoElemento = (b: Bloco): UsoDoElemento | undefined => (b.tipo === 'elemento' ? b : b.tipo === 'codigo' ? b.caixa : undefined);
/** Muda o uso no lugar em que ele estiver. */
export const comUso = <B extends Bloco>(b: B, mudanca: Partial<UsoDoElemento>): B =>
  b.tipo === 'elemento' ? { ...b, ...mudanca } : b.tipo === 'codigo' && b.caixa ? { ...b, caixa: { ...b.caixa, ...mudanca } } : b;
/** O R roda estes blocos, na ordem do documento. */
export const rodaR = (b: Bloco): b is BlocoCodigo | BlocoItem => b.tipo === 'codigo' || b.tipo === 'item';
export const todosOsBlocos = (p: Projeto) => p.secoes.flatMap((s) => s.blocos);
/** Os blocos de uma página em fluxo, linha por linha: dois de meia página seguidos dividem a mesma. */
export function linhasDaPagina(blocos: readonly Bloco[]): Bloco[][] {
  const linhas: Bloco[][] = [];
  for (let i = 0; i < blocos.length; i++) {
    const b = blocos[i]!, seguinte = blocos[i + 1];
    linhas.push(b.largura === 'meia' && seguinte?.largura === 'meia' ? [b, blocos[++i]!] : [b]);
  }
  return linhas;
}
export function novoId(p: Projeto, usados: Iterable<string> = []) {
  // O nome de um grupo sai daqui também, e reaproveitá-lo juntaria blocos que nada têm em comum.
  const ids = new Set([...usados, ...todosOsBlocos(p).flatMap((b) => [b.id, b.grupo ?? b.id])]);
  let i = 1;
  while (ids.has('b' + i)) i++;
  return 'b' + i;
}
export function acharBloco(p: Projeto, id: string) {
  for (const [indiceDaSecao, secao] of p.secoes.entries()) {
    const indice = secao.blocos.findIndex((b) => b.id === id);
    if (indice >= 0) return { bloco: secao.blocos[indice]!, secao, indiceDaSecao, indice };
  }
  return null;
}
export function novoBloco(tipo: Exclude<Bloco['tipo'], 'elemento' | 'item'> | 'titulo', id: string): Bloco {
  switch (tipo) {
    case 'titulo':
      return { tipo: 'texto', id, html: '<p>Novo título</p>', estilo: { negrito: true, tamanho: 21 } };
    case 'texto':
      return { tipo, id, html: '<p>Novo texto</p>' };
    case 'codigo':
      return {
        tipo,
        id,
        r: '1 + 1',
        mostrarCodigo: true,
        mostrarResultado: true,
        executar: true,
        tempoLimite: 10,
      };
    case 'imagem':
      return { tipo, id, arquivo: '' };
    case 'forma':
      return { tipo, id, forma: 'retangulo', estilo: { tema: 'azul' }, cantos: 10, opacidade: 100 };
    case 'tabela':
      return {
        tipo,
        id,
        linhas: [
          ['Coluna 1', 'Coluna 2', 'Coluna 3'],
          ['', '', ''],
          ['', '', ''],
        ],
      };
  }
}
export function aplicarEstilo(b: Bloco, mudanca: Partial<Estilo>): Bloco {
  const estilo = { ...b.estilo, ...mudanca };
  if (mudanca.tema) {
    if (!('fundo' in mudanca)) delete estilo.fundo;
    if (!('cor' in mudanca)) delete estilo.cor;
  }
  const caixa = (e?: Estilo) =>
    Boolean(e?.borda || (e?.fundo && e.fundo !== 'transparent') || (e?.tema && e.tema !== 'branco'));
  if (!soLivre(b.tipo) && mudanca.recuo === undefined) {
    if (caixa(estilo) && !estilo.recuo && (mudanca.tema || mudanca.borda || mudanca.fundo)) estilo.recuo = 16;
    else if (!caixa(estilo) && (mudanca.tema === 'branco' || (caixa(b.estilo) && estilo.recuo === 16)))
      estilo.recuo = 0;
  }
  return { ...b, estilo };
}
const entidades: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' };
export function textoDoHtml(html: string) {
  return html
    .replace(/<br\s*\/?>|<\/(?:p|li|div|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (t, k: string) => {
      if (!k.startsWith('#')) return Object.hasOwn(entidades, k) ? entidades[k]! : t;
      const n = Number(k.slice(1).replace(/^x/i, '0x'));
      return n <= 0x10ffff ? String.fromCodePoint(n) : t;
    })
    .trim();
}
export function rotuloDoBloco(b: Bloco, elementos: Elemento[]): string {
  switch (b.tipo) {
    case 'texto':
      return textoDoHtml(b.html).split('\n')[0] || 'Texto vazio';
    case 'codigo':
      return b.r.split('\n')[0]!;
    case 'tabela':
      return 'Tabela';
    case 'imagem':
      return 'Imagem';
    case 'item':
      return b.rotulo;
    case 'forma':
      return { retangulo: 'Retângulo', oval: 'Oval', linha: 'Linha' }[b.forma];
    case 'elemento': {
      const e = elementos.find((e) => e.nome === b.modelo);
      const chave = e?.tipo === 'html' ? e.campos[0] : b.copia?.html.match(/\{\{\s*([\p{L}\d_]+)/u)?.[1];
      return (chave && b.campos[chave]) || e?.rotulo || 'Elemento';
    }
  }
}
