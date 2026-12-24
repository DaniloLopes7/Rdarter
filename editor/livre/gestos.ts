import { acharBloco } from '../../nucleo/blocos';
import { alvos, arredondar, dimensoes, encaixar, medir, redimensionar as redimensionarMoldura, type Caixa, type Guia } from '../../nucleo/livre';
import { inserirBloco, removerBlocos } from '../../nucleo/secoes';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { arrastarDocumento, cancelarArraste, terminarArraste, usarDocumento } from '../estado/documento';
import { fecharMenu, selecionar, usarInterface } from '../estado/interface';
import { medidasDosLivres } from '../estado/medidas';
import { clonar, companheiros, deslocar, mudarMoldura, soltos, uniao } from './acoes';
import { espacoIgual, type Espaco } from './espacos';
import { porGesto } from './gesto';

export type Alca = { x: -1 | 0 | 1; y: -1 | 0 | 1 };
/** Só o que os gestos usam do evento: serve o do React e o do navegador. */
export type Aperto = Pick<PointerEvent, 'button' | 'clientX' | 'clientY' | 'shiftKey' | 'altKey' | 'stopPropagation'>;

const COMECO = 3, CAPTURA = 6, BORDA = 24, RITMO = 14;
export const mostrar = (n: number) => String(arredondar(n)).replace('.', ',');

interface Movimento {
  /** Milímetros, na folha em que o ponteiro está. */
  x: number; y: number; dx: number; dy: number; x0: number; y0: number;
  /** 6 px na tela, em milímetros. */
  tolerancia: number;
  shift: boolean; ctrl: boolean; alt: boolean;
  secao: string;
}
interface Fases { mover: (m: Movimento) => void; soltar?: (andou: boolean) => void; cancelar?: () => void; trocaDeFolha?: boolean }

let atual: { cancelar: () => void } | null = null, apertando = false;
/** Verdadeiro entre apertar e soltar o botão: o foco que o clique causa não deve mudar a seleção. */
export const estaApertando = () => apertando;
/** Esc: desfaz o gesto em curso. Devolve falso se não havia nenhum. */
export function cancelarGesto(): boolean {
  if (!atual) return false;
  atual.cancelar();
  return true;
}
function marcarAperto() {
  apertando = true;
  const soltar = () => { apertando = false; removeEventListener('pointerup', soltar, true); removeEventListener('pointercancel', soltar, true); };
  addEventListener('pointerup', soltar, true);
  addEventListener('pointercancel', soltar, true);
}

/** Segue o ponteiro até soltar. Junta os eventos de um quadro em uma conta só e rola a área perto das bordas. */
function rastrear(e: Aperto, secao: string, fases: Fases) {
  atual?.cancelar();
  const p = usarDocumento.getState().projeto, achada = document.querySelector<HTMLElement>(`[data-folha="${CSS.escape(secao)}"]`);
  if (!p || !achada) return;
  let folha = achada;
  const area = folha.closest('.rd-corpo'), largura = dimensoes(p.pagina).largura;
  let ultimo = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, ctrlKey: false, metaKey: false, altKey: e.altKey }, quadro = 0, andou = false;
  const ler = () => {
    const r = folha.getBoundingClientRect(), mm = largura / r.width;
    return { x: (ultimo.clientX - r.left) * mm, y: (ultimo.clientY - r.top) * mm, mm };
  };
  const o = ler();
  const passo = () => {
    quadro = 0;
    const r = area?.getBoundingClientRect();
    if (area && r) {
      const antes = area.scrollTop, fundo = Math.min(r.bottom, innerHeight);
      area.scrollTop += ultimo.clientY > fundo - BORDA ? RITMO : ultimo.clientY < r.top + BORDA ? -RITMO : 0;
      // Parado na borda, continua rolando; no fim da área, para de pedir quadros.
      if (area.scrollTop !== antes) quadro = requestAnimationFrame(passo);
    }
    // Procura a cada quadro: ao rolar com o bloco na mão, outras páginas entram na tela.
    if (fases.trocaDeFolha) folha = [...document.querySelectorAll<HTMLElement>('[data-folha]')].find(f => { const c = f.getBoundingClientRect(); return ultimo.clientX >= c.left && ultimo.clientX <= c.right && ultimo.clientY >= c.top && ultimo.clientY <= c.bottom; }) ?? folha;
    const n = ler();
    fases.mover({ x: n.x, y: n.y, dx: n.x - o.x, dy: n.y - o.y, x0: o.x, y0: o.y, tolerancia: CAPTURA * n.mm, shift: ultimo.shiftKey, ctrl: ultimo.ctrlKey || ultimo.metaKey, alt: ultimo.altKey, secao: folha.dataset['folha']! });
  };
  const pedir = () => { if (andou && !quadro) quadro = requestAnimationFrame(passo); };
  const aoMover = (q: PointerEvent) => {
    if (!q.buttons && q.pointerType === 'mouse') return aoSoltar();
    ultimo = { clientX: q.clientX, clientY: q.clientY, shiftKey: q.shiftKey, ctrlKey: q.ctrlKey, metaKey: q.metaKey, altKey: q.altKey };
    if (!andou && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < COMECO) return;
    andou = true;
    q.preventDefault();
    pedir();
  };
  // Apertar ou soltar Shift, Alt e Ctrl vale na hora, sem esperar o mouse andar.
  const aoTeclar = (q: KeyboardEvent) => {
    if (!['Shift', 'Alt', 'Control', 'Meta'].includes(q.key)) return;
    ultimo = { ...ultimo, shiftKey: q.shiftKey, ctrlKey: q.ctrlKey, metaKey: q.metaKey, altKey: q.altKey };
    if (andou) q.preventDefault();
    pedir();
  };
  const largar = () => {
    cancelAnimationFrame(quadro);
    removeEventListener('pointermove', aoMover); removeEventListener('pointerup', aoSoltar); removeEventListener('pointercancel', cancelar);
    removeEventListener('keydown', aoTeclar); removeEventListener('keyup', aoTeclar);
    area?.removeEventListener('scroll', pedir);
    atual = null;
    porGesto(null);
  };
  const aoSoltar = () => {
    if (quadro) { cancelAnimationFrame(quadro); passo(); }
    if (!atual) return;
    largar();
    fases.soltar?.(andou);
  };
  const cancelar = () => { largar(); fases.cancelar?.(); };
  addEventListener('pointermove', aoMover); addEventListener('pointerup', aoSoltar); addEventListener('pointercancel', cancelar);
  addEventListener('keydown', aoTeclar); addEventListener('keyup', aoTeclar);
  area?.addEventListener('scroll', pedir, { passive: true });
  atual = { cancelar };
}

/** Outra mudança, como um desfazer, encerrou o arraste no documento: o mouse não deve recomeçá-lo. */
const interrompido = (comecou: boolean) => comecou && !usarDocumento.getState().arrastando && cancelarGesto();
const lista = (secao: string) => usarDocumento.getState().projeto?.secoes.find(s => s.id === secao)?.blocos ?? [];

// ----- Apertar um bloco -----
export function apertarBloco(e: Aperto, id: string, secao: string) {
  if (e.button) return;
  e.stopPropagation();
  marcarAperto();
  const blocos = lista(secao), b = blocos.find(q => q.id === id);
  if (!b) return;
  const agora = usarInterface.getState().selecao.filter(i => blocos.some(q => q.id === i)), grupo = companheiros(b, blocos);
  if (e.shiftKey) {
    // O bloco novo entra já; o que estava na seleção só sai se o mouse não andar. Andando, tudo vai em linha reta.
    const estava = agora.includes(id), ids = estava ? agora : [...agora, ...grupo];
    if (!estava) selecionar(ids, secao);
    const tirar = () => selecionar(agora.filter(i => !grupo.includes(i)), secao);
    if (b.travado) { if (estava) tirar(); return; }
    return carregar(e, ids, secao, andou => { if (!andou && estava) tirar(); });
  }
  if (b.travado) return laco(e, secao, () => selecionar(grupo, secao));
  const novo = !agora.includes(id), ids = novo ? grupo : agora;
  if (novo) selecionar(ids, secao); else if (usarInterface.getState().menu) fecharMenu();
  carregar(e, ids, secao, andou => { if (!andou && !novo && agora.length > grupo.length) selecionar(grupo, secao); });
}

/** Passa os blocos para outra página livre. Um grupo dividido entre duas páginas deixa de ser grupo. */
function mudarDeFolha(p: Projeto, ids: readonly string[], destino: string): Projeto {
  const origem = p.secoes.find(s => s.blocos.some(b => b.id === ids[0])), s = p.secoes.find(q => q.id === destino);
  if (!origem || !s || origem === s) return p;
  const levados = origem.blocos.filter(b => ids.includes(b.id)), topo = Math.max(0, ...s.blocos.map(b => b.camada ?? 0));
  const ordem = [...levados].sort((a, b) => (a.camada ?? 0) - (b.camada ?? 0));
  const inteiro = (b: Bloco) => origem.blocos.every(q => q.grupo !== b.grupo || ids.includes(q.id));
  return levados.reduce((q, { grupo, ...b }, i) => {
    const original = levados[i]!;
    return inserirBloco(q, { ...b, ...(grupo && inteiro(original) ? { grupo } : {}), camada: topo + 1 + ordem.indexOf(original) } as Bloco, { secao: destino, indice: s.blocos.length + i });
  }, removerBlocos(p, [...ids]));
}

/** Arrasta a seleção. Alt na hora de apertar leva uma cópia. */
function carregar(e: Aperto, selecao: readonly string[], secao: string, soltar?: (andou: boolean) => void, cancelar?: () => void) {
  const p = usarDocumento.getState().projeto, s = p?.secoes.find(q => q.id === secao);
  if (!p || !s) return;
  const originais = s.blocos.filter(b => !b.travado && selecao.includes(b.id));
  if (!originais.length) return;
  const copias = e.altKey ? clonar(p, originais, s, 0) : null, levados = copias ?? originais, ids = levados.map(b => b.id);
  const medidas = medidasDosLivres(p);
  const U = uniao(originais.map(b => medir(b, medidas))), { largura, altura } = dimensoes(p.pagina), antes = usarInterface.getState();
  // Em outra página, os alvos são os blocos dela.
  const guardados = new Map<string, { linhas: ReturnType<typeof alvos>; outras: Caixa[] }>();
  const alvosDe = (id: string) => {
    let r = guardados.get(id);
    if (!r) {
      const folha = p.secoes.find(q => q.id === id)!, fora = copias ? [] : ids;
      guardados.set(id, r = { linhas: alvos(folha, p.pagina, fora, medidas), outras: folha.blocos.filter(b => !fora.includes(b.id) && !b.travado).map(b => medir(b, medidas)) });
    }
    return r;
  };
  let comecou = false;
  rastrear(e, secao, {
    trocaDeFolha: true,
    mover: m => {
      if (interrompido(comecou)) return;
      let { dx, dy } = m, guias: Guia[] = [];
      const espacos: Espaco[] = [], { linhas, outras } = alvosDe(m.secao), reta = m.shift && m.secao === secao;
      const soX = reta && Math.abs(dx) > Math.abs(dy), soY = reta && !soX;
      if (soX) dy = 0;
      if (soY) dx = 0;
      if (!m.ctrl) {
        const grade = usarInterface.getState().grade, r = encaixar(U, dx, dy, { x: soY ? [] : linhas.x, y: soX ? [] : linhas.y }, m.tolerancia, grade);
        guias = r.guias;
        const livre = { x: dx, y: dy };
        if (!soY) dx = r.dx;
        if (!soX) dy = r.dy;
        for (const eixo of ['x', 'y'] as const) {
          if (eixo === 'x' ? soY : soX) continue;
          // A linha de alinhamento vale mais que o espaço igual, e o espaço igual vale mais que a grade.
          const preso = guias.some(g => g.eixo === eixo), base = { x: preso || eixo === 'y' ? dx : livre.x, y: preso || eixo === 'x' ? dy : livre.y };
          const igual = espacoIgual({ ...U, x: U.x + base.x, y: U.y + base.y }, eixo, outras, preso ? 0.05 : m.tolerancia);
          if (!igual) continue;
          espacos.push(...igual.espacos);
          if (!preso) { if (eixo === 'x') dx = base.x + igual.ajuste; else dy = base.y + igual.ajuste; }
        }
      }
      // Pelo menos 5 mm ficam na folha, para o bloco nunca se perder.
      const x = Math.max(5 - U.x - U.largura, Math.min(largura - 5 - U.x, dx)), y = Math.max(5 - U.y - U.altura, Math.min(altura - 5 - U.y, dy));
      if (x !== dx) guias = guias.filter(g => g.eixo !== 'x');
      if (y !== dy) guias = guias.filter(g => g.eixo !== 'y');
      arrastarDocumento(origem => {
        const base = copias ? copias.reduce((q, b) => inserirBloco(q, b, { secao, indice: Infinity }), origem) : origem;
        return deslocar(mudarDeFolha(base, ids, m.secao), ids, x, y);
      });
      if (!comecou) { comecou = true; if (copias) selecionar(ids, secao); }
      const caixa = { ...U, x: U.x + x, y: U.y + y };
      porGesto({ secao: m.secao, tipo: 'mover', caixa, guias, espacos, texto: `X ${mostrar(caixa.x)}   Y ${mostrar(caixa.y)} mm` });
    },
    soltar: andou => {
      terminarArraste();
      const projeto = usarDocumento.getState().projeto, onde = projeto && acharBloco(projeto, ids[0]!)?.secao.id;
      if (andou && onde && onde !== secao) selecionar(ids, onde);
      soltar?.(andou);
    },
    cancelar: () => {
      cancelarArraste();
      if (copias && comecou) selecionar(antes.selecao, secao);
      cancelar?.();
    },
  });
}

// ----- Puxar uma alça -----
export function puxarAlca(e: Aperto, id: string, secao: string, alca: Alca) {
  if (e.button) return;
  e.stopPropagation();
  marcarAperto();
  const p = usarDocumento.getState().projeto, s = p?.secoes.find(q => q.id === secao), b = s?.blocos.find(q => q.id === id);
  if (!p || !s || !b?.moldura || b.travado) return;
  const medidas = medidasDosLivres(p), inicial = { ...b.moldura, ...medir(b, medidas) }, linhas = alvos(s, p.pagina, [id], medidas), minimo = b.tipo === 'forma' ? 0.3 : 5;
  // Só a borda puxada procura encaixe: ela vai ao núcleo como uma caixa sem tamanho.
  const borda = { x: inicial.x + (alca.x > 0 ? inicial.largura : 0), y: inicial.y + (alca.y > 0 ? inicial.altura : 0), largura: 0, altura: 0 };
  let comecou = false;
  rastrear(e, secao, {
    mover: m => {
      if (interrompido(comecou)) return;
      const proporcao = m.shift && !!alca.x && !!alca.y;
      let { dx, dy } = m, guias: Guia[] = [];
      if (!m.ctrl) ({ dx, dy, guias } = encaixar(borda, dx, dy, { x: alca.x ? linhas.x : [], y: alca.y ? linhas.y : [] }, m.tolerancia, usarInterface.getState().grade));
      const nova = redimensionarMoldura(inicial, alca, dx, dy, { proporcao, centro: m.alt, minimo });
      // Altura automática: quem manda é o conteúdo, que se acomoda na largura nova.
      const { altura, ...semAltura } = nova;
      arrastarDocumento(origem => mudarMoldura(origem, id, nova.alturaAutomatica ? semAltura : { ...semAltura, altura }));
      comecou = true;
      const agora = usarDocumento.getState().projeto!, caixa = medir(acharBloco(agora, id)!.bloco, medidasDosLivres(agora));
      const naBorda = (g: Guia) => Math.min(Math.abs(g.em - caixa[g.eixo]), Math.abs(g.em - caixa[g.eixo] - caixa[g.eixo === 'x' ? 'largura' : 'altura'])) < 0.1;
      const esticar = (g: Guia): Guia => { const [i, t] = g.eixo === 'x' ? [caixa.y, caixa.altura] : [caixa.x, caixa.largura]; return { ...g, de: Math.min(g.de, i), ate: Math.max(g.ate, i + t) }; };
      porGesto({ secao, tipo: 'redimensionar', caixa, guias: proporcao ? [] : guias.filter(naBorda).map(esticar), texto: `${mostrar(caixa.largura)} × ${mostrar(caixa.altura)} mm` });
    },
    soltar: terminarArraste,
    cancelar: cancelarArraste,
  });
}

// ----- Laço -----
/** Arrastar no vazio, ou sobre um bloco travado. `clicar` vale se o mouse não andou. */
export function laco(e: Aperto, secao: string, clicar?: () => void) {
  if (e.button) return;
  marcarAperto();
  const p = usarDocumento.getState().projeto, blocos = lista(secao), antes = usarInterface.getState().selecao;
  if (!p) return;
  const medidas = medidasDosLivres(p), mantidos = e.shiftKey ? antes.filter(i => blocos.some(b => b.id === i)) : [];
  const caixas = blocos.filter(b => !b.travado).map(b => ({ b, c: medir(b, medidas), grupo: soltos(companheiros(b, blocos), blocos) }));
  if (!mantidos.length) selecionar([], secao);
  rastrear(e, secao, {
    mover: m => {
      const o = { x: Math.min(m.x, m.x0), y: Math.min(m.y, m.y0), largura: Math.abs(m.x - m.x0), altura: Math.abs(m.y - m.y0) }, ids = new Set(mantidos);
      const direita = o.x + o.largura, base = o.y + o.altura;
      for (const { c, grupo } of caixas) {
        const toca = c.x <= direita && c.x + c.largura >= o.x && c.y <= base && c.y + c.altura >= o.y;
        // Começar o laço dentro de um bloco grande não o seleciona: só vale quando o laço cruza a borda dele.
        const envolve = c.x < o.x && c.y < o.y && c.x + c.largura > direita && c.y + c.altura > base;
        if (toca && !envolve) for (const id of grupo) ids.add(id);
      }
      const agora = usarInterface.getState().selecao;
      if (agora.length !== ids.size || agora.some(id => !ids.has(id))) selecionar([...ids], secao);
      porGesto({ secao, tipo: 'laco', caixa: o });
    },
    soltar: andou => { if (!andou) clicar?.(); },
    cancelar: () => selecionar(antes, secao),
  });
}
