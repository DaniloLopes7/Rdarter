import type { Secao } from '../nucleo/tipos';
import { lacunasDaPagina, type Lacuna } from '../nucleo/lacunas';
import { cartaoDe } from '../nucleo/livre';
import { MODELOS_NOVOS, type ModeloNovo } from '../nucleo/modelos/novos';
import { acharPagina } from '../nucleo/montar';

const limpo = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Palavras que não dizem o assunto. */
const COMUNS = new Set('para com que por uma dos das nos nas sobre documento pdf relatorio modelo pagina paginas fazer criar quero preciso meu minha seu sua mais como apresentacao'.split(' '));
const raizes = (t: string) => (limpo(t).match(/[a-z0-9]{3,}/g) ?? []).filter((p) => !COMUNS.has(p)).map((p) => p.slice(0, Math.max(4, Math.min(6, p.length - 2))));
const linha = (m: ModeloNovo) => `${m.chave}: ${m.nome}. ${m.para[0]!.toUpperCase()}${m.para.slice(1)}`;
function nota(m: ModeloNovo, procura: readonly string[]) {
  const campos: [string, number][] = [[`${m.chave} ${m.nome}`, 5], [m.para, 3], [m.paginas.join(' '), 2], [m.descricao, 1]];
  return procura.reduce((n, r) => n + Math.max(0, ...campos.map(([t, peso]) => (limpo(t).split(/[^a-z0-9]+/).some((p) => p.startsWith(r)) ? peso : 0))), 0);
}
const COMO_VER = 'Veja o que preencher com modelos { "ver": ["chave"] }. Uma página só: "chave/2".';

/** Uma linha por modelo. Com busca, só os que combinam, com o que há em cada página. */
export function listarModelos(busca?: string): string {
  if (!busca?.trim()) return `${COMO_VER}\n${MODELOS_NOVOS.map(linha).join('\n')}`;
  const procura = raizes(busca), achados = MODELOS_NOVOS.map((m) => ({ m, n: nota(m, procura) })).filter((a) => a.n > 1).sort((a, b) => b.n - a.n).slice(0, 5);
  if (!achados.length) return `Nenhum modelo combina com “${busca}”. Não force um que não serve: leia guia, assunto design, e descreva as páginas com clima e partes (desenhar_pagina). Se quiser conferir, modelos sem busca mostra a lista inteira.`;
  return `${COMO_VER} Todo texto muda, então escolha pelo que as páginas mostram, e não pelo assunto do exemplo. Se nenhuma mostra o que você precisa, use desenhar_pagina (guia design), ou uma capa daqui com páginas desenhadas.\n${achados.map(({ m }) => `${linha(m)}${deitado(m) ? ' (deitado)' : ''}\n${m.paginas.map((p, i) => `  ${m.chave}/${i + 1} ${p}`).join('\n')}`).join('\n')}`;
}
const deitado = (m: ModeloNovo) => m.criar().pagina.orientacao === 'paisagem';

/** O limite que a IA lê: perto do tamanho do exemplo, porque é com ele que a página fica bonita. */
const limite = (l: Lacuna) => !l.exemplo ? Math.min(40, l.cabem ?? 40) : Math.min(l.cabem ?? Infinity, Math.ceil(l.exemplo.length * 1.6) + 4);
function linhaDaLacuna(l: Lacuna): string {
  const exemplo = l.exemplo.replaceAll('\n', ' / ') || '(vazio)';
  switch (l.tipo) {
    case 'foto': return `${l.chave} ${exemplo}`;
    case 'numeros': return `${l.chave} [${l.quantos} números] ${exemplo}`;
    case 'nomes': return `${l.chave} [${l.quantos} nomes${l.cabem ? ` até ${l.cabem}` : ''}] ${exemplo.replaceAll('"', '')}`;
    case 'sim-nao': return `${l.chave} [${l.quantos} TRUE ou FALSE] ${exemplo}`;
    case 'tabela': return `${l.chave} [linhas com |]\n  ${l.exemplo.replaceAll('\n', '\n  ')}`;
    default: return `${l.chave} [até ${limite(l)}] ${exemplo}`;
  }
}
/** O que dá para trocar em uma página, uma lacuna por linha. `vistos`: textos que já apareceram e valem para todas. */
export function lacunasEmTexto(s: Secao, indice: number, vistos = new Set<string>()): string {
  // O que está no mesmo cartão vem junto, senão a legenda de um número parece ser de outro.
  const lista = lacunasDaPagina(s, indice), cartoes = new Map<string, Lacuna[]>();
  for (const l of lista) { const k = cartaoDe(s, s.blocos.find((b) => b.id === l.bloco)!); cartoes.set(k, [...(cartoes.get(k) ?? []), l]); }
  return [...cartoes.values()].flat().filter((l) => {
    if (l.tipo !== 'texto' || !l.exemplo || l.exemplo.length > 60) return true;
    const novo = !vistos.has(l.exemplo);
    vistos.add(l.exemplo);
    return novo;
  }).map(linhaDaLacuna).join('\n');
}
export function verModelos(chaves: readonly string[]): string {
  const partes: string[] = [];
  for (const chave of chaves) {
    const { modelo, indice, original } = acharPagina(chave), quais = chave.includes('/') ? [indice] : modelo.paginas.map((_, i) => i), vistos = new Set<string>();
    partes.push(`# ${modelo.nome}: ${deitado(modelo) ? 'deitado' : 'em pé'}, cor ${modelo.cores.destaque}`);
    for (const i of quais) partes.push(`## ${modelo.chave}/${i + 1} ${modelo.paginas[i]}\n${lacunasEmTexto(original.secoes[i]!, i, vistos)}`);
  }
  return `Mande em conteudo só as chaves que mudam. "" tira o texto. / quebra a linha. Um texto que se repete em todas as páginas aparece uma vez, e vale para todas.\n${partes.join('\n')}`;
}
