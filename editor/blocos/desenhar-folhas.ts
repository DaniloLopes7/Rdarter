import { empacotar } from '../../nucleo/folhas';
import type { BlocoFolhas, DesenhoDePontos } from '../../nucleo/tipos';

/*
 * Plantas em pontos, do gerador que ilustra o Guia-R. Os números e a ordem dos sorteios são os de lá:
 * a mesma semente devolve o mesmo desenho, ponto por ponto.
 */
type Tela = OffscreenCanvasRenderingContext2D;
type Sorteio = () => number;
type Tipo = 'leafy' | 'fern' | 'flower' | 'umbel';
interface Ponto { x: number; y: number; a: number }
interface Planta extends Ponto { tipo: Tipo; len: number; k: number; sub: number }
export type PedidoDeFolhas = Pick<BlocoFolhas, 'composicao' | 'semente' | 'topo'> & { /** Altura dividida pela largura. */ proporcao: number };

function rng(seed: number): Sorteio {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const criarTela = (largura: number, altura: number, leitura = false) => {
  const canvas = new OffscreenCanvas(largura, altura);
  return { canvas, g: canvas.getContext('2d', { willReadFrequently: leitura })! };
};

function stemPath(R: Sorteio, x: number, y: number, a: number, len: number, bend: number): Ponto[] {
  const n = 70, step = len / n, pts: Ponto[] = [];
  for (let i = 0; i <= n; i++){ pts.push({x, y, a}); a += bend + (R() - .5) * .022; x += Math.cos(a) * step; y += Math.sin(a) * step; }
  return pts;
}
function drawStem(g: Tela, pts: Ponto[], w0: number) {
  g.strokeStyle = '#1e1e1e'; g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++){
    g.lineWidth = w0 * (1 - i / pts.length) + 4.2;      // nunca mais fino que um ponto
    g.beginPath(); g.moveTo(pts[i - 1]!.x, pts[i - 1]!.y); g.lineTo(pts[i]!.x, pts[i]!.y); g.stroke();
  }
}
/* Folha lanceolada: base arredondada, ponta afinada, nervura central curva, nervuras laterais
   discretas e serrilhado só nas folhas grandes. Preenchimento escuro para a silhueta não se
   desfazer no pontilhado. */
function leaf(g: Tela, x: number, y: number, a: number, L: number, W: number, veins = true) {
  g.save(); g.translate(x, y); g.rotate(a);
  const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  const bend = (h - .5) * .14, asym = .94 + h * .12;
  const base = L * .1, len = L - base;
  const serr = W > 9 ? Math.round(10 + h * 5) : 0;
  const mid = (t: number) => ({ x: base + len * t, y: bend * len * t * t });
  const half = (t: number) => {
    let s = Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), 1.05) * (1 - .2 * t);
    if (serr && t > .1 && t < .94) s *= 1 - .05 * ((t * serr) % 1);
    return W * .62 * s;
  };
  g.strokeStyle = '#1a1a1a'; g.lineCap = 'round'; g.lineWidth = Math.max(3.2, W * .09);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(base * 1.2, 0); g.stroke();
  const N = 64; g.beginPath();
  for (let i = 0; i <= N; i++){ const t = i / N, p = mid(t); g.lineTo(p.x, p.y - half(t) * asym); }
  for (let i = N; i >= 0; i--){ const t = i / N, p = mid(t); g.lineTo(p.x, p.y + half(t) * (2 - asym)); }
  g.closePath();
  const Wm = W * .62, gr = g.createLinearGradient(0, -Wm, 0, Wm);
  gr.addColorStop(0, '#0c0c0c'); gr.addColorStop(.45, '#262626'); gr.addColorStop(.55, '#2c2c2c'); gr.addColorStop(1, '#0e0e0e');
  g.fillStyle = gr; g.fill();
  if (veins && W > 4){
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(240,238,232,.42)';
    for (let i = 0; i < 20; i++){
      const p0 = mid(i / 20), p1 = mid((i + 1) / 20 * .96);
      g.lineWidth = Math.max(.8, W * .06 * (1 - i / 25));
      g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke();
    }
    const n = W > 8 ? 6 : 4;
    g.strokeStyle = 'rgba(240,238,232,.2)'; g.lineWidth = Math.max(.7, W * .03);
    for (let j = 1; j <= n; j++){
      const t0 = .08 + j * (.8 / (n + .6)), t1 = Math.min(.96, t0 + .14), p0 = mid(t0), p1 = mid(t1), pc = mid(t0 + .05);
      for (const sd of [-1, 1]){
        const k = sd < 0 ? asym : 2 - asym;
        g.beginPath(); g.moveTo(p0.x, p0.y);
        g.quadraticCurveTo(pc.x, pc.y + sd * half(t0) * .45 * k, p1.x, p1.y + sd * half(t1) * .8 * k); g.stroke();
      }
    }
  }
  g.restore();
}
function blossom(g: Tela, R: Sorteio, x: number, y: number, r: number) {
  for (let k = 0; k < 9; k++){
    g.save(); g.translate(x, y); g.rotate(k * Math.PI * 2 / 9 + R() * .15);
    const gr = g.createRadialGradient(r * .3, 0, 0, r * .55, 0, r * .55);
    gr.addColorStop(0, '#202020'); gr.addColorStop(1, '#4a4a4a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(r * .55, 0, r * .48, r * .19, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.fillStyle = '#0e0e0e'; g.beginPath(); g.arc(x, y, r * .25, 0, Math.PI * 2); g.fill();
}
function leafy(g: Tela, R: Sorteio, x: number, y: number, a: number, len: number, w0: number, depth: number) {
  const pts = stemPath(R, x, y, a, len, -(.003 + (R() - .5) * .005)); drawStem(g, pts, w0);
  const n = pts.length - 1, k = 5;
  for (let i = 5; i < n - 3; i += k){
    const p = pts[i]!, t = i / n, side = (i / k) % 2 ? 1 : -1;
    const L = len * (depth ? .19 : .13) * (.5 + Math.sin(Math.PI * Math.min(1, t + .12)) * .65);
    leaf(g, p.x, p.y, p.a + side * (.85 + R() * .2), L, L * .4);
  }
  const e = pts[n]!; leaf(g, e.x, e.y, e.a, len * .09, len * .034);
}
function fern(g: Tela, R: Sorteio, x: number, y: number, a: number, len: number, s: number) {
  const pts = stemPath(R, x, y, a, len, -.004); drawStem(g, pts, s * .006);
  const n = pts.length - 1;
  for (let i = 4; i < n; i += 3){
    const p = pts[i]!, t = i / n, L = len * .13 * Math.pow(1 - t, .8) + 3;
    for (const side of [-1, 1]) leaf(g, p.x, p.y, p.a + side * 1.05, L, L * .24, L > s * .05);
  }
}
function flower(g: Tela, R: Sorteio, x: number, y: number, a: number, len: number, s: number) {
  const pts = stemPath(R, x, y, a, len, -.005); drawStem(g, pts, s * .005);
  const n = pts.length - 1;
  for (let i = 8; i < n - 10; i += 11){ const p = pts[i]!, side = (i / 11) % 2 ? 1 : -1, L = len * .19; leaf(g, p.x, p.y, p.a + side * .55, L, L * .16, false); }
  const m = pts[Math.floor(n * .6)]!;
  const bud = stemPath(R, m.x, m.y, m.a - .65, len * .24, .008); drawStem(g, bud, s * .003);
  const be = bud[bud.length - 1]!; blossom(g, R, be.x, be.y, s * .028);
  const e = pts[n]!; blossom(g, R, e.x, e.y, s * .05);
}
function umbel(g: Tela, R: Sorteio, x: number, y: number, a: number, len: number, s: number) {
  const pts = stemPath(R, x, y, a, len, .002); drawStem(g, pts, s * .004);
  const n = pts.length - 1;
  for (let i = 9; i < n * .6; i += 12){ const p = pts[i]!; leaf(g, p.x, p.y, p.a + ((i / 12) % 2 ? .9 : -.9), len * .14, len * .032, false); }
  const e = pts[n]!; g.strokeStyle = '#1e1e1e'; g.lineWidth = 3; g.fillStyle = '#141414';
  for (let k = 0; k < 15; k++){
    const ang = e.a + (k / 14 - .5) * 1.8, r = s * .08 * (.8 + R() * .25);
    const ex = e.x + Math.cos(ang) * r, ey = e.y + Math.sin(ang) * r;
    g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(ex, ey); g.stroke();
    for (let d = 0; d < 4; d++){ g.beginPath(); g.arc(ex + (R() - .5) * s * .012, ey + (R() - .5) * s * .012, s * .0048, 0, 7); g.fill(); }
  }
}
const PLANTA: Record<Tipo, (g: Tela, R: Sorteio, p: Planta, s: number) => void> = {
  leafy:  (g, R, p, s) => leafy(g, R, p.x, p.y, p.a, p.len, s * .011 * Math.max(.75, p.k), 0),
  fern:   (g, R, p, s) => fern(g, R, p.x, p.y, p.a, p.len, s),
  flower: (g, R, p, s) => flower(g, R, p.x, p.y, p.a, p.len, s),
  umbel:  (g, R, p, s) => umbel(g, R, p.x, p.y, p.a, p.len, s),
};
const FATOR: Record<Tipo, number> = { leafy: .95, fern: .9, flower: .8, umbel: .7 };

/** Põe as plantas por tentativa, da maior para a menor, até que nenhuma encoste em outra. */
function compor({ composicao, semente, topo }: PedidoDeFolhas, w: number, h: number) {
  const R = rng(semente * 7919 + 13), s = Math.min(w, h * .86);
  const GW = 160, GH = Math.max(1, Math.round(GW * h / w)), ocup = new Uint8Array(GW * GH);
  const { canvas: mask, g: mg } = criarTela(w, h, true), { g: tg } = criarTela(GW, GH, true);
  const grade = (plant: Planta) => {
    mg.clearRect(0, 0, w, h); PLANTA[plant.tipo](mg, rng(plant.sub), plant, s);
    tg.clearRect(0, 0, GW, GH); tg.drawImage(mask, 0, 0, GW, GH);
    const d = tg.getImageData(0, 0, GW, GH).data, cel = new Uint8Array(GW * GH);
    for (let i = 0; i < cel.length; i++) cel[i] = d[i * 4 + 3]! > 12 ? 1 : 0;
    return cel;
  };
  const cabe = (cel: Uint8Array) => {
    const folga = 4;
    let alto = GH, xmin = GW, xmax = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (!cel[y * GW + x]) continue;
      alto = Math.min(alto, y); xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
      for (let dy = -folga; dy <= folga; dy++) for (let dx = -folga; dx <= folga; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < GH && xx >= 0 && xx < GW && ocup[yy * GW + xx]) return false;
      }
    }
    return alto >= topo * GH && xmin >= GW * .035 && xmax <= GW * .965;
  };
  const tipos: Tipo[] = ['leafy', 'fern', 'flower', 'umbel'];
  let plano: [Tipo, number, number][];
  if (composicao === 'capa') plano = [['leafy', .12, .92], ['fern', .88, .92], ['flower', .38, .82], ['umbel', .62, .74]];
  else {
    const principal = tipos[semente % 4]!, outros = tipos.filter(t => t !== principal);
    const xs = R() < .55 ? [.18, .5, .82] : [.28, .72], ordem = xs.map((_, i) => i).sort(() => R() - .5);
    plano = xs.map((x, i) => [i === ordem[0] ? principal : outros[Math.floor(R() * 3)]!, x, i === ordem[0] ? 1 : .85]);
    plano.sort((p, q) => q[2] - p[2]);
  }
  const util = h * (1 - topo), aceitas: Planta[] = [];
  for (const [tipo, x0, escala] of plano) {
    for (let t = 0; t < 120; t++) {
      const relax = t / 120, x = w * (x0 + (R() - .5) * (.08 + .14 * relax));
      const lean = (.5 - x / w) * .6 + (R() - .5) * .35, a = -Math.PI / 2 + lean;
      const len = util * FATOR[tipo] * escala * (1.45 - .85 * relax) * (.94 + R() * .08) / Math.max(.8, Math.cos(lean));
      const plant: Planta = { tipo, x, y: h * (1.02 + R() * .02), a, len, k: escala, sub: Math.floor(R() * 1e9) }, cel = grade(plant);
      if (!cabe(cel)) continue;
      for (let i = 0; i < cel.length; i++) if (cel[i]) ocup[i] = 1;
      aceitas.push(plant);
      break;
    }
  }
  return { plantas: aceitas, s };
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

export function desenharFolhas(p: PedidoDeFolhas): DesenhoDePontos {
  // A capa do guia foi desenhada mais fina que as aberturas de capítulo.
  const [largura, casa] = p.composicao === 'capa' ? [2480, 7] : [1600, 5], altura = Math.round(largura * p.proporcao);
  const w = 1600, h = Math.max(1, Math.round(w * altura / largura)), { canvas, g } = criarTela(w, h);
  g.fillStyle = '#efefec'; g.fillRect(0, 0, w, h);
  const { plantas, s } = compor(p, w, h);
  g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = s * .008; g.shadowOffsetX = s * .003; g.shadowOffsetY = s * .004;
  for (const planta of plantas) PLANTA[planta.tipo](g, rng(planta.sub), planta, s);
  const colunas = Math.ceil(largura / casa), linhas = Math.ceil(altura / casa), { g: t } = criarTela(colunas, linhas, true);
  t.imageSmoothingQuality = 'high'; t.drawImage(canvas, 0, 0, colunas, linhas);
  const d = t.getImageData(0, 0, colunas, linhas).data, casas = new Uint8Array(colunas * linhas);
  for (let i = 0; i < casas.length; i++) {
    const luz = (0.2126 * d[i * 4]! + 0.7152 * d[i * 4 + 1]! + 0.0722 * d[i * 4 + 2]!) / 255;
    const y = Math.floor(i / colunas), x = i % colunas;
    casas[i] = 1 - Math.min(1, Math.max(0, (luz - .5) * 1.3 + .5)) > BAYER[(y & 3) * 4 + (x & 3)]! ? 1 : 0;
  }
  return { largura: +(largura / casa).toFixed(3), altura: +(altura / casa).toFixed(3), pontos: empacotar(casas) };
}
