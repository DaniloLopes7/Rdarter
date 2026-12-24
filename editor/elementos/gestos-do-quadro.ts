import type { PointerEvent as Aperto } from 'react';
import { encaixar, redimensionar, type Caixa, type Guia } from '../../nucleo/geometria';
import type { ModeloDePeca } from '../../nucleo/pecas';
import { alturaDaPeca, alvosDoQuadro, LARGURA_DO_QUADRO, medidaDoQuadro, medirPeca, moverPecas, mudarQuadro, temQuadro, type Desenho } from '../../nucleo/quadro';
import { avisarImpedimento, caixaDaPeca, chaveDaPeca, comNomes, comPecaEm, pecasDoQuadro, pecasSelecionadas, prenderNoQuadro, selecionarPecas, usarQuadro, type GestoNoQuadro } from '../estado/quadro';
import { arrastarRascunho, cancelarArrasteDoRascunho, terminarArrasteDoRascunho, usarRascunho, type Rascunho } from '../estado/rascunho';

export type AlcaDoQuadro = { x: -1 | 0 | 1; y: -1 | 0 | 1 };
const COMECO = 3, CAPTURA = 6;
const desenhoDe = ({ html, css, exemplo }: Rascunho): Desenho => ({ html, css, exemplo });
const porGesto = (gesto: GestoNoQuadro | null) => usarQuadro.setState({ gesto });

interface Movimento { dx: number; dy: number; /** Ponteiro na janela. */ x: number; y: number; shift: boolean; ctrl: boolean }
interface Fases { mover: (m: Movimento) => void; soltar: (andou: boolean) => void; cancelar?: () => void }
let atual: (() => void) | null = null;
/** Esc: desfaz o gesto em curso. Devolve falso se não havia nenhum. */
export function cancelarGestoDoQuadro(): boolean {
  if (!atual) return false;
  atual();
  return true;
}
/** Segue o ponteiro até soltar, com uma conta por quadro da tela. `dx` e `dy` saem em px da tela. */
function rastrear(e: Pick<Aperto, 'clientX' | 'clientY'>, fases: Fases) {
  atual?.();
  let ultimo = { x: e.clientX, y: e.clientY, shift: false, ctrl: false }, quadro = 0, andou = false;
  const passo = () => { quadro = 0; fases.mover({ ...ultimo, dx: ultimo.x - e.clientX, dy: ultimo.y - e.clientY }); };
  const largar = () => {
    cancelAnimationFrame(quadro);
    removeEventListener('pointermove', aoMover); removeEventListener('pointerup', aoSoltar); removeEventListener('pointercancel', cancelar);
    atual = null;
    porGesto(null);
  };
  const cancelar = () => { largar(); if (andou) cancelarArrasteDoRascunho(); fases.cancelar?.(); };
  const aoSoltar = () => {
    if (quadro) { cancelAnimationFrame(quadro); passo(); }
    if (!atual) return;
    largar();
    if (andou) terminarArrasteDoRascunho();
    fases.soltar(andou);
  };
  const aoMover = (q: PointerEvent) => {
    if (!q.buttons && q.pointerType === 'mouse') return aoSoltar();
    ultimo = { x: q.clientX, y: q.clientY, shift: q.shiftKey, ctrl: q.ctrlKey || q.metaKey };
    if (!andou && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < COMECO) return;
    andou = true;
    q.preventDefault();
    quadro ||= requestAnimationFrame(passo);
  };
  addEventListener('pointermove', aoMover); addEventListener('pointerup', aoSoltar); addEventListener('pointercancel', cancelar);
  atual = cancelar;
}
const uniao = (caixas: readonly Caixa[]): Caixa => {
  const x = Math.min(...caixas.map(c => c.x)), y = Math.min(...caixas.map(c => c.y));
  return { x, y, largura: Math.max(...caixas.map(c => c.x + c.largura)) - x, altura: Math.max(...caixas.map(c => c.y + c.altura)) - y };
};
const inteiro = (n: number) => String(Math.round(n));

/** Aperta uma peça: seleciona e, se o mouse andar, arrasta a seleção. Ctrl solta das guias, e Shift anda em linha reta. */
export function apertarPeca(e: Aperto, chave: string) {
  if (e.button) return;
  const antes = pecasSelecionadas(usarRascunho.getState()).map(chaveDaPeca), estava = antes.includes(chave);
  if (!estava) selecionarPecas(e.shiftKey ? [...antes, chave] : [chave]);
  const comShift = e.shiftKey, chaves = pecasSelecionadas(usarRascunho.getState()).map(chaveDaPeca), { naTela } = usarQuadro.getState();
  if (!naTela) return;
  const caixas = chaves.flatMap(c => caixaDaPeca(c) ?? []), U = uniao(caixas);
  const alvos = alvosDoQuadro(naTela, pecasDoQuadro(usarRascunho.getState().rascunho).flatMap(p => chaves.includes(chaveDaPeca(p)) ? [] : naTela.caixas[p.indice] ?? []));
  let classes = chaves;
  rastrear(e, {
    mover: m => {
      let dx = m.dx / naTela.escala, dy = m.dy / naTela.escala, guias: Guia[] = [];
      const soX = m.shift && Math.abs(dx) >= Math.abs(dy), soY = m.shift && !soX;
      if (soX) dy = 0;
      if (soY) dx = 0;
      if (!m.ctrl) {
        const r = encaixar(U, dx, dy, alvos, CAPTURA / naTela.escala, false);
        if (!soY) dx = r.dx;
        if (!soX) dy = r.dy;
        guias = r.guias.filter(g => g.eixo === 'x' ? !soY : !soX);
      }
      const lugar = prenderNoQuadro({ ...U, x: U.x + dx, y: U.y + dy }, naTela);
      dx = lugar.x - U.x; dy = lugar.y - U.y;
      arrastarRascunho(origem => {
        const r = comNomes(desenhoDe(origem), chaves);
        classes = r.classes;
        return moverPecas(r.desenho, Object.fromEntries(classes.map((c, i) => [c, { x: caixas[i]!.x + dx, y: caixas[i]!.y + dy }])));
      });
      selecionarPecas(classes);
      porGesto({ tipo: 'mover', caixa: { ...U, ...lugar }, guias, texto: `${inteiro(lugar.x)} × ${inteiro(lugar.y)}` });
    },
    soltar: andou => {
      if (andou || !estava) return;
      selecionarPecas(comShift ? antes.filter(c => c !== chave) : [chave]);
    },
    cancelar: () => selecionarPecas(chaves),
  });
}

/** Puxa uma alça da peça. Shift mantém a proporção. Só os lados mudam a largura: a altura continua a do conteúdo. */
export function puxarAlcaDaPeca(e: Aperto, chave: string, alca: AlcaDoQuadro) {
  const { naTela } = usarQuadro.getState(), caixa = caixaDaPeca(chave);
  if (e.button || !naTela || !caixa) return;
  const alvos = alvosDoQuadro(naTela, pecasDoQuadro(usarRascunho.getState().rascunho).flatMap(p => chaveDaPeca(p) === chave ? [] : naTela.caixas[p.indice] ?? []));
  rastrear(e, {
    mover: m => {
      let dx = m.dx / naTela.escala, dy = m.dy / naTela.escala, guias: Guia[] = [];
      if (!m.ctrl && !m.shift) {
        // Só a borda puxada procura uma guia, e não a caixa toda.
        const borda = { x: caixa.x + caixa.largura * (alca.x + 1) / 2, y: caixa.y + caixa.altura * (alca.y + 1) / 2, largura: 0, altura: 0 }, r = encaixar(borda, dx, dy, alvos, CAPTURA / naTela.escala, false);
        dx = r.dx; dy = r.dy;
        guias = r.guias.filter(g => g.eixo === 'x' ? alca.x : alca.y);
      }
      const novo = redimensionar({ ...caixa, alturaAutomatica: false }, alca, dx, dy, { proporcao: m.shift, centro: false, minimo: 8 });
      let feita = chave;
      arrastarRascunho(origem => {
        const { desenho, classes: [classe] } = comNomes(desenhoDe(origem), [chave]);
        feita = classe!;
        return medirPeca(desenho, feita, { ...novo, altura: alca.y ? novo.altura : alturaDaPeca(desenho.css, feita) });
      });
      selecionarPecas([feita]);
      porGesto({ tipo: 'medir', caixa: { ...novo, altura: alca.y ? novo.altura : caixa.altura }, guias, texto: `${inteiro(novo.largura)} × ${inteiro(alca.y ? novo.altura : caixa.altura)}` });
    },
    soltar: () => {},
  });
}
/** Puxa a borda de baixo do quadro. */
export function puxarBase(e: Aperto) {
  const { naTela } = usarQuadro.getState(), { html, css } = usarRascunho.getState().rascunho, minima = medidaDoQuadro(html, css)?.altura ?? 0;
  if (e.button || !naTela) return;
  rastrear(e, {
    mover: m => {
      const altura = Math.max(20, (minima || naTela.altura) + m.dy / naTela.escala);
      arrastarRascunho(o => mudarQuadro(desenhoDe(o), { altura }));
      porGesto({ tipo: 'medir', caixa: { x: 0, y: 0, largura: naTela.largura, altura }, texto: `Altura ${inteiro(altura)}` });
    },
    soltar: () => {},
  });
}
/** Arrasta em um lugar vazio: seleciona as peças que o laço toca. */
export function lacarPecas(e: Aperto, area: DOMRect) {
  const { naTela } = usarQuadro.getState();
  if (e.button || !naTela) return;
  const antes = e.shiftKey ? pecasSelecionadas(usarRascunho.getState()).map(chaveDaPeca) : [], pecas = pecasDoQuadro(usarRascunho.getState().rascunho);
  const noDesenho = (x: number, y: number) => ({ x: (x - area.left - naTela.esquerda) / naTela.escala, y: (y - area.top - naTela.topo) / naTela.escala }), a = noDesenho(e.clientX, e.clientY);
  selecionarPecas(antes);
  rastrear(e, {
    mover: m => {
      const b = noDesenho(m.x, m.y), caixa = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), largura: Math.abs(b.x - a.x), altura: Math.abs(b.y - a.y) };
      const toca = (c: Caixa | undefined) => !!c && c.x < caixa.x + caixa.largura && c.x + c.largura > caixa.x && c.y < caixa.y + caixa.altura && c.y + c.altura > caixa.y;
      selecionarPecas([...new Set([...antes, ...pecas.filter(p => toca(naTela.caixas[p.indice])).map(chaveDaPeca)])]);
      porGesto({ tipo: 'laco', caixa });
    },
    soltar: () => {}, cancelar: () => selecionarPecas(antes),
  });
}

/** O clique que o navegador manda logo depois de um arraste não deve inserir a peça de novo. */
let veioDeArraste = false;
export const cliqueDeArraste = () => veioDeArraste;
const esquecerClique = () => { veioDeArraste = true; setTimeout(() => { veioDeArraste = false; }); };
/** Traz uma peça da lista. Sobre a prévia, ela já aparece no lugar em que vai ficar. */
export function trazerPeca(e: Aperto, peca: ModeloDePeca) {
  if (e.button) return;
  const pecas = usarRascunho.getState().pecas;
  let parado = false, classe: string | null = null;
  rastrear(e, {
    mover: m => {
      if (parado) return;
      if (!usarQuadro.getState().trazendo && avisarImpedimento(peca)) { parado = true; return; }
      const lugarDaPrevia = document.querySelector('[data-area-do-quadro]'), area = lugarDaPrevia?.getBoundingClientRect(), fundo = lugarDaPrevia?.parentElement?.getBoundingClientRect(), { naTela } = usarQuadro.getState(), { rascunho } = usarRascunho.getState();
      // O fundo em volta também aceita: soltar abaixo do quadro o faz crescer.
      const dentro = !!area && !!fundo && m.x >= fundo.left && m.x <= fundo.right && m.y >= fundo.top && m.y <= fundo.bottom;
      usarQuadro.setState({ trazendo: { peca, x: m.x, y: m.y, dentro } });
      if (!dentro) { classe = null; arrastarRascunho(() => ({})); return porGesto(null); }
      const eraQuadro = temQuadro(rascunho.html), escala = eraQuadro && naTela ? naTela.escala : area.width / LARGURA_DO_QUADRO, largura = naTela && eraQuadro ? naTela.largura : LARGURA_DO_QUADRO;
      const w = peca.largura ?? 100, h = peca.altura ?? 40, x = (m.x - area.left - (naTela?.esquerda ?? 0)) / escala - w / 2, y = (m.y - area.top - (naTela?.topo ?? 0)) / escala - Math.min(h / 2, 20);
      const outras = naTela && eraQuadro ? naTela.caixas.slice(0, classe ? -1 : undefined) : [], r = m.ctrl ? { dx: 0, dy: 0, guias: [] } : encaixar({ x, y, largura: w, altura: h }, 0, 0, alvosDoQuadro({ largura, altura: naTela?.altura ?? area.height / escala }, outras), CAPTURA / escala, false);
      const lugar = { x: Math.max(0, Math.min(largura - Math.min(w, largura), x + r.dx)), y: Math.max(0, y + r.dy) };
      arrastarRascunho(origem => { const novo = comPecaEm(origem, peca, lugar, area.height / (area.width / LARGURA_DO_QUADRO)); classe = novo.classe; return novo.desenho; });
      if (classe) selecionarPecas([classe]);
      porGesto({ tipo: 'mover', caixa: { ...lugar, largura: w, altura: h }, guias: r.guias, texto: `${inteiro(lugar.x)} × ${inteiro(lugar.y)}` });
    },
    soltar: andou => {
      if (andou) esquecerClique();
      usarQuadro.setState({ trazendo: null });
      selecionarPecas(classe ? [classe] : pecas);
    },
    cancelar: () => { esquecerClique(); usarQuadro.setState({ trazendo: null }); selecionarPecas(pecas); },
  });
}
