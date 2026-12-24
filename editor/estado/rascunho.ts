import { create } from 'zustand';
import { camposDoHtml, nomeDoElemento, problemaDoCss } from '../../nucleo/elemento';
import { EXEMPLOS_DE_ITEM } from '../../nucleo/exemplos-de-item';
import { lerFuncao } from '../../nucleo/item';
import { PECAS } from '../../nucleo/pecas';
import { inserirPeca, QUADRO_VAZIO, type Desenho } from '../../nucleo/quadro';
import type { Elemento, ElementoDeFuncao, ElementoHtml, PreviaDaFuncao, ValorDeAjuste } from '../../nucleo/tipos';
import { salvarElemento, usarBiblioteca } from './biblioteca';
import { avancar, comPasso, criarJuncao, historicoVazio, voltar, type Historico } from './historico';
import { avisar } from './interface';

export interface Rascunho { rotulo: string; html: string; css: string; exemplo: Readonly<Record<string, string>>; /** Fonte própria de cada campo. */ fontes?: Readonly<Record<string, string>>; /** Item em R. `valores` servem só para experimentar. */ r: string; icone: string; valores: Readonly<Record<string, ValorDeAjuste>> }

export interface EstadoDoRascunho extends Historico<Rascunho> {
  rascunho: Rascunho;
  /** Nome do elemento na biblioteca; `null` enquanto nunca foi salvo. */
  nome: string | null;
  sujo: boolean;
  modo: 'html' | 'funcao';
  /** O item veio de um arquivo, e a pessoa ainda não aceitou rodar. */
  conferir: boolean;
  aba: 'html' | 'css';
  meiaPagina: boolean;
  /** Peças selecionadas na prévia. */
  pecas: readonly string[];
  /** Para onde a seta de voltar leva, e quais botões de salvar aparecem. */
  voltarPara: 'elementos' | 'montar';
  /** Bloco de código que pediu esta caixa. Ao salvar, é ele que a recebe. */
  codigo: string | null;
}
/** Um quadro com título e texto: quem abre a tela já vê o que arrastar. */
const PRIMEIRO_QUADRO = [['titulo', 20], ['paragrafo', 60]].reduce<Desenho>((d, [classe, y]) => inserirPeca(d, PECAS.find(p => p.classe === classe)!, { x: 24, y: Number(y) }).desenho,
  QUADRO_VAZIO);
export const RASCUNHO_VAZIO: Rascunho = {
  rotulo: '',
  ...PRIMEIRO_QUADRO,
  r: EXEMPLOS_DE_ITEM[0].r, icone: 'item', valores: {},
};
export const usarRascunho = create<EstadoDoRascunho>()(() => ({ rascunho: RASCUNHO_VAZIO, nome: null, sujo: false, modo: 'html', conferir: false, aba: 'html', meiaPagina: false, pecas: [], voltarPara: 'elementos', codigo: null, ...historicoVazio }));
const { getState: ler, setState: por } = usarRascunho;
const juncao = criarJuncao();

/** Só o que impede de ler o CSS. Um CSS sem regra ainda é válido. */
export function erroDeSintaxe(css: string): string | null {
  const problema = problemaDoCss(css);
  return problema?.startsWith('CSS:') ? problema : null;
}
export const rascunhoDe = (e: ElementoHtml | ElementoDeFuncao): Rascunho => ({ ...RASCUNHO_VAZIO, rotulo: e.rotulo, ...(e.tipo === 'html' ? { html: e.html, css: e.css, exemplo: e.exemplo, fontes: e.fontes } : { r: e.r, icone: e.icone }) });

export function porRascunho(rascunho: Rascunho, o: Partial<Pick<EstadoDoRascunho, 'nome' | 'sujo' | 'voltarPara' | 'modo' | 'conferir' | 'codigo'>> = {}) {
  antesDoArraste = null;
  juncao.encerrar();
  por({ rascunho, nome: null, sujo: false, modo: 'html', conferir: false, aba: 'html', pecas: [], voltarPara: 'elementos', codigo: null, ...historicoVazio, ...o });
}
export function mudarRascunho(mudanca: Partial<Rascunho> | ((r: Rascunho) => Partial<Rascunho>), etiqueta?: string) {
  terminarArrasteDoRascunho();
  const s = ler(), m = typeof mudanca === 'function' ? mudanca(s.rascunho) : mudanca;
  if ((Object.keys(m) as (keyof Rascunho)[]).every(k => m[k] === s.rascunho[k])) return;
  por({ rascunho: { ...s.rascunho, ...m }, sujo: true, ...(juncao.junta(etiqueta) ? { passado: s.passado, futuro: [] } : comPasso(s, s.rascunho)) });
}
// ----- Arraste: do primeiro movimento ao soltar, um passo só -----
let antesDoArraste: Pick<EstadoDoRascunho, 'rascunho' | 'passado' | 'futuro' | 'sujo'> | null = null;

/** Mesma regra de `arrastarDocumento`: `f` recebe sempre o rascunho de antes do arraste. */
export function arrastarRascunho(f: (origem: Rascunho) => Partial<Rascunho>) {
  const s = ler();
  const primeiro = !antesDoArraste;
  antesDoArraste ??= { rascunho: s.rascunho, passado: s.passado, futuro: s.futuro, sujo: s.sujo };
  const origem = antesDoArraste.rascunho;
  por({ rascunho: { ...origem, ...f(origem) }, sujo: true, ...(primeiro ? comPasso(s, origem) : {}) });
}
export function terminarArrasteDoRascunho() {
  if (!antesDoArraste) return;
  const { rascunho: antes } = antesDoArraste, { rascunho } = ler();
  if ((Object.keys(antes) as (keyof Rascunho)[]).every(k => antes[k] === rascunho[k])) return cancelarArrasteDoRascunho();
  antesDoArraste = null;
  juncao.encerrar();
}
export function cancelarArrasteDoRascunho() {
  if (!antesDoArraste) return;
  const antes = antesDoArraste;
  antesDoArraste = null;
  por(antes);
}

function viajar(mover: typeof voltar) {
  cancelarArrasteDoRascunho();
  const s = ler(), r = mover<Rascunho>(s, s.rascunho);
  if (!r) return;
  juncao.encerrar();
  por({ rascunho: r.valor, sujo: true, ...r.historico });
}
export const desfazerRascunho = () => viajar(voltar);
export const refazerRascunho = () => viajar(avancar);
export const descartarRascunho = () => por({ sujo: false });

/** Devolve o elemento salvo, ou `null` se a gravação falhou ou o CSS está pela metade. */
/** `previa`: o que a função desenhou com este código. */
export async function salvarRascunho(previa?: PreviaDaFuncao | null): Promise<Elemento | null> {
  terminarArrasteDoRascunho();
  // A limpeza do núcleo descarta por inteiro um CSS que não consegue ler: gravar agora apagaria o estilo.
  const { modo } = ler(), problema = modo === 'html' ? erroDeSintaxe(ler().rascunho.css) : null;
  if (modo === 'funcao' && !lerFuncao(ler().rascunho.r)) { avisar('O item não foi salvo. Falta uma função no código', 'Fechar'); return null; }
  if (problema) { avisar(`O elemento não foi salvo. ${problema}`, 'Ver o CSS', () => por({ aba: 'css' })); return null; }
  const { rascunho, nome, conferir } = ler(), rotulo = rascunho.rotulo.trim() || (modo === 'html' ? 'Elemento sem nome' : 'Item sem nome');
  // Um campo que saiu do HTML não deixa a fonte para trás.
  const fontes = Object.entries(rascunho.fontes ?? {}).filter(([c]) => camposDoHtml(rascunho.html).includes(c));
  const elemento: ElementoHtml | ElementoDeFuncao = {
    formato: 'rdarter/elemento', versao: 2, rotulo,
    ...(modo === 'html' ? { tipo: 'html', html: rascunho.html, css: rascunho.css, campos: camposDoHtml(rascunho.html), exemplo: { ...rascunho.exemplo }, ...(fontes.length && { fontes: Object.fromEntries(fontes) }) } : { tipo: 'funcao', r: rascunho.r, icone: rascunho.icone, ...(conferir ? { conferir } : previa && { previa }) }),
    nome: nome ?? nomeDoElemento(rotulo, usarBiblioteca.getState().elementos.map(e => e.nome)),
  };
  const salvo = await salvarElemento(elemento);
  if (!salvo) return null;
  // Continua "não salvo" se a pessoa mexeu durante a gravação.
  por(s => ({ nome: salvo.nome, sujo: s.rascunho !== rascunho, rascunho: s.rascunho === rascunho ? { ...rascunho, rotulo } : s.rascunho }));
  return salvo;
}
