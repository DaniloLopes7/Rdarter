import { create } from 'zustand';
import type { Caixa, Guia } from '../../nucleo/geometria';
import type { ModeloDePeca } from '../../nucleo/pecas';
import { temCodigo } from '../../nucleo/elemento';
import { alinharPecas, alturaDaPeca, duplicarPecas, emQuadro, inserirPeca, LARGURA_DO_QUADRO, lerQuadro, levarPecas, medidaDoQuadro, medirPeca, moverPecas, mudarQuadro, nomearPeca, temQuadro, tirarPecas, type Alinhamento, type Desenho, type Lugar, type PecaDoQuadro } from '../../nucleo/quadro';
import { avisar } from './interface';
import { desfazerRascunho, erroDeSintaxe, mudarRascunho, usarRascunho, type EstadoDoRascunho, type Rascunho } from './rascunho';

/** O quadro como está desenhado agora. As medidas são em px do desenho, a partir de onde a margem das peças começa a contar. */
export interface QuadroNaTela {
  /** Px da tela em um px do desenho. */
  escala: number;
  /** Canto do conteúdo do quadro, em px da tela, dentro da área da prévia. */
  esquerda: number; topo: number;
  largura: number; altura: number;
  caixas: readonly Caixa[];
}
export interface GestoNoQuadro { tipo: 'mover' | 'medir' | 'laco'; caixa: Caixa; texto?: string; guias?: readonly Guia[] }
export const usarQuadro = create<{ naTela: QuadroNaTela | null; /** O HTML escrito e o que o navegador montou têm as mesmas peças. */ confere: boolean; gesto: GestoNoQuadro | null; /** Peça da lista que o mouse está trazendo. */ trazendo: { peca: ModeloDePeca; x: number; y: number; dentro: boolean } | null }>()(() => ({ naTela: null, confere: true, gesto: null, trazendo: null }));

/** Sem classe própria, a peça é conhecida pelo lugar no código até a primeira mudança. */
export const chaveDaPeca = (p: PecaDoQuadro) => p.classe ?? '#' + p.indice;
export const pecasDoQuadro = ({ html }: Pick<Rascunho, 'html'>) => lerQuadro(html, '')?.pecas ?? [];
/** A seleção, sem o que um desfazer ou o código já tirou. */
export const pecasSelecionadas = (s: Pick<EstadoDoRascunho, 'rascunho' | 'pecas'>) => (s.pecas.length ? pecasDoQuadro(s.rascunho).filter(p => s.pecas.includes(chaveDaPeca(p))) : []);
export const selecionarPecas = (pecas: readonly string[]) => usarRascunho.setState({ pecas });
/** Regra que os controles de aparência mudam: a da peça selecionada, a do quadro ou, sem quadro, a primeira. */
export function seletorEmEdicao(s: Pick<EstadoDoRascunho, 'rascunho' | 'pecas'>): string | undefined {
  const [p, outra] = pecasSelecionadas(s);
  return p?.classe && !outra ? '.' + p.classe : medidaDoQuadro(s.rascunho.html, '')?.seletor;
}

const desenhoDe = (r: Rascunho): Desenho => ({ html: r.html, css: r.css, exemplo: r.exemplo });
/** Dá classe própria a cada peça da seleção que ainda não tem. */
export function comNomes(d: Desenho, chaves: readonly string[]): { desenho: Desenho; classes: string[] } {
  const classes = chaves.map(c => {
    if (!c.startsWith('#')) return c;
    const r = nomearPeca(d, Number(c.slice(1)));
    d = r.desenho;
    return r.classe;
  });
  return { desenho: d, classes };
}
/** Muda as peças selecionadas em um passo do desfazer. `etiqueta` junta as mudanças seguidas do mesmo controle. */
export function mudarPecas(f: (d: Desenho, classes: string[]) => Desenho, etiqueta?: string) {
  const s = usarRascunho.getState(), chaves = pecasSelecionadas(s).map(chaveDaPeca);
  if (!chaves.length || erroDeSintaxe(s.rascunho.css)) return;
  const { desenho, classes } = comNomes(desenhoDe(s.rascunho), chaves);
  mudarRascunho(f(desenho, classes), etiqueta && `peca:${classes.join()}:${etiqueta}`);
  selecionarPecas(classes);
}

// ----- Medidas -----
export const caixaDaPeca = (chave: string): Caixa | null => {
  const i = pecasDoQuadro(usarRascunho.getState().rascunho).findIndex(p => chaveDaPeca(p) === chave);
  return usarQuadro.getState().naTela?.caixas[i] ?? null;
};
/** As chaves passam a ser as classes de agora: uma peça pode ter acabado de ganhar a dela. */
function caixasDe(classes: readonly string[]): Record<string, Caixa> {
  const { rascunho: _, ...s } = usarRascunho.getState(), pecas = pecasSelecionadas({ ...s, rascunho: _ }), { naTela } = usarQuadro.getState();
  return Object.fromEntries(classes.flatMap((c, i) => { const p = pecas[i], caixa = p && naTela?.caixas[p.indice]; return caixa ? [[c, caixa]] : []; }));
}
/** Uma peça não sai toda do quadro: sobram 10 px para pegar de volta. */
export function prenderNoQuadro(c: Caixa, { largura }: { largura: number }): Lugar {
  return { x: Math.min(largura - 10, Math.max(10 - c.largura, c.x)), y: Math.max(10 - c.altura, c.y) };
}

// ----- Ações -----
export const deslocarPecas = (dx: number, dy: number, etiqueta = 'mover') => mudarPecas((d, classes) => {
  const { naTela } = usarQuadro.getState();
  return naTela ? moverPecas(d, Object.fromEntries(Object.entries(caixasDe(classes)).map(([c, q]) => [c, prenderNoQuadro({ ...q, x: q.x + dx, y: q.y + dy }, naTela)]))) : d;
}, etiqueta);
export const mudarMedidaDaPeca = (m: Partial<Caixa>, etiqueta: string) => mudarPecas((d, [c]) => {
  const q = c && caixasDe([c])[c];
  return q ? medirPeca(d, c, { ...q, altura: alturaDaPeca(d.css, c), ...m }) : d;
}, etiqueta);
export const alturaAutomatica = (sim: boolean) => mudarPecas((d, [c]) => { const q = c && caixasDe([c])[c]; return q ? medirPeca(d, c, { ...q, altura: sim ? null : q.altura }) : d; });
export const alinharSelecao = (como: Alinhamento) => mudarPecas((d, classes) => { const { naTela } = usarQuadro.getState(); return naTela ? moverPecas(d, alinharPecas(caixasDe(classes), naTela, como)) : d; });
export const paraCamadaDoQuadro = (para: 'frente' | 'tras') => mudarPecas((d, classes) => levarPecas(d, classes, para));
export function excluirPecas() {
  const quantas = pecasSelecionadas(usarRascunho.getState()).length;
  if (!quantas) return;
  mudarPecas((d, classes) => tirarPecas(d, classes));
  selecionarPecas([]);
  avisar(quantas === 1 ? 'Peça excluída' : `${quantas} peças excluídas`, 'Desfazer', desfazerRascunho);
}
export function duplicarSelecao() {
  let novas: string[] = [], pedidas = 0;
  mudarPecas((d, classes) => { const r = duplicarPecas(d, classes, caixasDe(classes)); novas = r.classes; pedidas = classes.length; return r.desenho; });
  if (novas.length) selecionarPecas(novas);
  if (novas.length < pedidas) avisar(UM_CODIGO_SO, 'Fechar');
}
const UM_CODIGO_SO = 'Cada elemento tem um código R só';
/** Encolhe ou estica o quadro até a última peça, com a mesma folga de cima. */
export function ajustarAltura() {
  const { naTela } = usarQuadro.getState();
  if (!naTela?.caixas.length) return;
  const topo = Math.max(0, Math.min(...naTela.caixas.map(c => c.y)));
  mudarRascunho(r => mudarQuadro(desenhoDe(r), { altura: Math.max(...naTela.caixas.map(c => c.y + c.altura)) + Math.min(topo, 40) }));
}
export const mudarMedidaDoQuadro = (m: { largura?: number; altura?: number }, etiqueta: string) => mudarRascunho(r => mudarQuadro(desenhoDe(r), m), `quadro:${etiqueta}`);

// ----- Inserir -----
/** Motivo para a peça não entrar, ou `null`. */
export function impedimento(peca: ModeloDePeca): { texto: string; acao?: () => void } | null {
  const { html, css } = usarRascunho.getState().rascunho, problema = erroDeSintaxe(css);
  if (problema) return { texto: `Corrija o código antes de inserir. ${problema}`, acao: () => usarRascunho.setState({ aba: 'css' }) };
  return temCodigo(peca.html) && temCodigo(html) ? { texto: UM_CODIGO_SO } : null;
}
export function avisarImpedimento(peca: ModeloDePeca): boolean {
  const motivo = impedimento(peca);
  if (motivo) avisar(motivo.texto, motivo.acao ? 'Ver o CSS' : 'Fechar', motivo.acao ?? (() => {}));
  return !!motivo;
}
/** Com um clique ou Enter: abaixo da última peça ou, em um elemento em fluxo, no fim dele. */
export function acrescentarPeca(peca: ModeloDePeca) {
  if (avisarImpedimento(peca)) return;
  const { rascunho } = usarRascunho.getState(), { naTela } = usarQuadro.getState(), livre = temQuadro(rascunho.html);
  const fim = naTela && livre ? Math.max(8, ...naTela.caixas.map(c => c.y + c.altura)) : 8;
  const { desenho, classe } = inserirPeca(desenhoDe(rascunho), peca, { x: 24, y: fim + 12 });
  mudarRascunho(desenho);
  if (livre) selecionarPecas([classe]);
}
/** A peça no lugar em que o mouse está, sem gravar passo nenhum. Um elemento em fluxo vira quadro antes. */
export function comPecaEm(r: Rascunho, peca: ModeloDePeca, lugar: Lugar, alturaDoFluxo: number): { desenho: Desenho; classe: string } {
  return inserirPeca(emQuadro(desenhoDe(r), { largura: LARGURA_DO_QUADRO, altura: alturaDoFluxo }), peca, lugar);
}
/** Libera a posição de um elemento em fluxo: tudo o que ele tem vira uma peça só. */
export function posicionarLivremente(alturaDoFluxo: number) {
  mudarRascunho(r => emQuadro(desenhoDe(r), { largura: LARGURA_DO_QUADRO, altura: alturaDoFluxo }));
  avisar('O elemento virou um quadro. Arraste peças para qualquer ponto dele', 'Desfazer', desfazerRascunho);
}
