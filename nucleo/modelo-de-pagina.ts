import type { Bloco, ModeloDePagina, Projeto, Secao } from './tipos';
import { novoId, todosOsBlocos, usoDoElemento } from './blocos';
import { nomeDoElemento } from './elemento';
import { fonteDoApp, fontesDoElemento } from './fontes';
import { lerFuncao } from './funcao-r';
import { trocarPapel } from './secoes';

/** `usados`: os nomes que já existem. O nome é o do arquivo. */
export function paginaParaModelo(p: Projeto, secao: string, rotulo: string, usados: string[]): ModeloDePagina | null {
  const s = p.secoes.find((x) => x.id === secao);
  if (!s) return null;
  // O fundo pode vir do documento: sem isto a página perderia a cor em outro projeto.
  const copia: Secao = { ...structuredClone(s), ...(!s.fundo && p.pagina.fundo && { fundo: p.pagina.fundo }) };
  const nomes = new Set(copia.blocos.flatMap((b) => [b.estilo?.fonte, ...fontesDoElemento(b)])), css = copia.blocos.map((b) => (b.tipo === 'item' ? b.r + Object.values(b.valores).join() : usoDoElemento(b)?.copia?.css ?? '')).join('');
  const fontes = (p.fontes ?? []).filter((f) => nomes.has(f.nome) || css.includes(f.nome));
  return {
    formato: 'rdarter/modelo-de-pagina', versao: 1, nome: nomeDoElemento(rotulo, usados), rotulo,
    papel: { tamanho: p.pagina.tamanho, orientacao: p.pagina.orientacao }, secao: copia, ...(fontes.length && { fontes }),
  };
}
/** Arquivos que precisam ir junto com o modelo. */
export const arquivosDoModelo = (m: ModeloDePagina) => [
  ...new Set([...m.secao.blocos.flatMap((b) => (b.tipo === 'imagem' && b.arquivo ? [b.arquivo] : [])), ...(m.fontes ?? []).map((f) => f.arquivo)]),
];
/**
 * Põe a página na posição `indice`, com nomes novos para os blocos. `sortear` dá um número a cada item com sorteio:
 * o padrão da página se repete, e o desenho muda.
 */
export function inserirModelo(p: Projeto, m: ModeloDePagina, indice: number, sortear: () => number) {
  let base: Projeto = { ...p, pagina: { ...p.pagina, ...m.papel }, secoes: [structuredClone(m.secao)] };
  if (m.papel.tamanho !== p.pagina.tamanho || m.papel.orientacao !== p.pagina.orientacao) base = trocarPapel(base, p.pagina);
  const usados = new Set<string>(), grupos = new Map<string, string>();
  const novo = () => { const id = novoId(p, usados); usados.add(id); return id; };
  const blocos = base.secoes[0]!.blocos.map((b): Bloco => {
    const id = novo(), copia = { ...b, id };
    if (b.grupo) { if (!grupos.has(b.grupo)) grupos.set(b.grupo, novo()); copia.grupo = grupos.get(b.grupo)!; }
    if (copia.tipo === 'item' && lerFuncao(copia.r)?.ajustes.some((a) => a.nome === 'sorteio' && a.tipo === 'numero')) copia.valores = { ...copia.valores, sorteio: sortear() };
    return copia;
  });
  let n = p.secoes.length + 1;
  while (p.secoes.some((s) => s.id === 's' + n)) n++;
  const secao: Secao = { ...base.secoes[0]!, id: 's' + n, blocos };
  const secoes = p.secoes.slice();
  secoes.splice(indice, 0, secao);
  const fontes = [...(p.fontes ?? [])];
  for (const f of m.fontes ?? []) if (!fontes.some((x) => x.arquivo === f.arquivo)) fontes.push(f);
  return { projeto: { ...p, secoes, ...(fontes.length && { fontes }) } as Projeto, secao: secao.id };
}
/** Fontes que o documento pede e que não estão nem no app nem no projeto. */
export function fontesQueFaltam(p: Projeto): string[] {
  const nomes = new Set(todosOsBlocos(p).flatMap((b) => [...(b.estilo?.fonte ? [b.estilo.fonte] : []), ...fontesDoElemento(b)]));
  return [...nomes].filter((n) => !fonteDoApp(n) && !(p.fontes ?? []).some((f) => f.nome === n));
}
