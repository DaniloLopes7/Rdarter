import { getDocument, OPS, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
// @ts-expect-error O pacote não publica os tipos deste arquivo.
import * as trabalhador from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import type { FolhaMedida, TextoNaPagina } from '../nucleo/revisao';
import { contrasteDaLetra } from './contraste';

// Janela oculta sem outro processo: o PDF.js procura o trabalhador aqui antes de abrir um arquivo.
Object.assign(globalThis, { pdfjsWorker: trabalhador });
let aberto: PDFDocumentProxy | undefined;
export async function abrir(base64: string) {
  const dados = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  aberto = await getDocument({ data: dados, useWasm: false }).promise;
  return aberto.numPages;
}
/** PNG em base64 e a medida em milímetros. `aparar` tira o branco que sobra embaixo, e `folhaMm` é a altura de antes disso. */
export async function desenhar({ numero, dpi, aparar }: { numero: number; dpi: number; aparar: boolean }) {
  const pagina = await aberto!.getPage(numero), base = pagina.getViewport({ scale: 1 });
  // Folha A3 a 300 pontos por polegada já passa de 17 milhões; acima de 40, o Chromium devolveria uma imagem vazia.
  const escala = Math.min(dpi / 72, Math.sqrt(40_000_000 / (base.width * base.height))), viewport = pagina.getViewport({ scale: escala });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
  await pagina.render({ canvas, viewport }).promise;
  pagina.cleanup();
  let altura = canvas.height;
  if (aparar) {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height), linha = canvas.width * 4;
    const vazia = (y: number) => { for (let i = y * linha; i < (y + 1) * linha; i++) if (data[i] !== 255) return false; return true; };
    while (altura > 1 && vazia(altura - 1)) altura--;
  }
  let saida = canvas;
  if (altura < canvas.height) { saida = document.createElement('canvas'); saida.width = canvas.width; saida.height = altura; saida.getContext('2d')!.drawImage(canvas, 0, 0); }
  const mm = 25.4 / 72 / escala;
  return { png: saida.toDataURL('image/png').slice(22), larguraMm: saida.width * mm, alturaMm: saida.height * mm, folhaMm: base.height * 25.4 / 72 };
}

/** Várias páginas em uma imagem só, com o número em cima de cada uma. Uma IA paga por ponto de imagem: juntas, elas custam um quarto. */
export async function juntar(folhas: { numero: number; png: string }[]) {
  const imagens = await Promise.all(folhas.map(async ({ png }) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); return i; }));
  const deitada = imagens[0]!.width > imagens[0]!.height, n = imagens.length, colunas = Math.min(n, deitada ? (n > 6 ? 3 : 2) : n > 8 ? 5 : n === 5 || n === 6 ? 3 : 4), vao = 10, faixa = 18;
  const largura = Math.floor(Math.min(1560 / colunas - vao, deitada ? 760 : 560)), alturas = imagens.map((i) => Math.round(largura * i.height / i.width)), alta = Math.max(...alturas) + faixa + vao;
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  canvas.width = colunas * (largura + vao) + vao; canvas.height = Math.ceil(n / colunas) * alta + vao;
  c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.imageSmoothingQuality = 'high'; c.font = '600 14px sans-serif'; c.textBaseline = 'middle';
  for (const [i, imagem] of imagens.entries()) {
    const x = vao + (i % colunas) * (largura + vao), y = vao + Math.floor(i / colunas) * alta;
    c.fillStyle = '#ffffff'; c.fillText(String(folhas[i]!.numero), x, y + faixa / 2 - 1);
    c.drawImage(imagem, x, y + faixa, largura, alturas[i]!);
  }
  return canvas.toDataURL('image/png').slice(22);
}

/** Um número que muda quando a página muda. Serve para saber se quem já viu a página precisa ver de novo. */
export async function digital(numero: number) {
  const pagina = await aberto!.getPage(numero), base = pagina.getViewport({ scale: 1 }), viewport = pagina.getViewport({ scale: Math.min(50 / 72, Math.sqrt(2_000_000 / (base.width * base.height))) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
  await pagina.render({ canvas, viewport }).promise;
  pagina.cleanup();
  let n = 0x811c9dc5;
  for (const p of new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.buffer)) n = Math.imul(n ^ p, 0x01000193) ^ (n >>> 13);
  return `${canvas.width}x${canvas.height}-${(n >>> 0).toString(36)}`;
}

const MM = 25.4 / 72;
/** A maior faixa da folha sem nada desenhado. */
function lerPontos(canvas: HTMLCanvasElement) {
  const { width: w, height: h } = canvas, { data } = canvas.getContext('2d')!.getImageData(0, 0, w, h);
  return {
    data,
    /** Linhas iguais à de cima e com no máximo duas trocas de cor, como um painel ou uma barra lateral. */
    vazio() {
      const colunas = Array.from({ length: Math.floor(w / 4) }, (_, i) => i * 4), perto = (a: number, b: number) => Math.abs(data[a]! - data[b]!) + Math.abs(data[a + 1]! - data[b + 1]!) + Math.abs(data[a + 2]! - data[b + 2]!) < 9;
      let de = 0, ate = 0, inicio = 0;
      for (let y = 1; y <= h; y++) {
        let trocas = 0, vazia = y < h;
        for (const x of colunas) {
          if (!vazia) break;
          const aqui = (y * w + x) * 4;
          if (!perto(aqui, aqui - w * 4) || (x && !perto(aqui, aqui - 16) && ++trocas > 2)) vazia = false;
        }
        if (vazia) continue;
        if (y - inicio > ate - de) { de = inicio; ate = y; }
        inicio = y;
      }
      return { de, ate };
    },
  };
}
const ESCREVE = new Set<number>([OPS.showText, OPS.showSpacedText, OPS.nextLineShowText, OPS.nextLineSetSpacingShowText]);
/** Acha um traço ou uma forma que toca uma letra, comparando a folha pronta com a mesma folha sem as letras. */
function lerDesenhos(pronta: HTMLCanvasElement, nua: HTMLCanvasElement) {
  const { width: w, height: h } = pronta, ler = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, w, h).data, com = ler(pronta), sem = ler(nua);
  const longe = (a: Uint8ClampedArray, i: number, b: Uint8ClampedArray, j: number) => Math.abs(a[i]! - b[j]!) + Math.abs(a[i + 1]! - b[j + 1]!) + Math.abs(a[i + 2]! - b[j + 2]!) > 110;
  /** `base` é a linha em que a letra se apoia, e `corpo`, o tamanho dela. Tudo em pontos da imagem. */
  return (x: number, base: number, largura: number, corpo: number) => {
    const e = Math.max(1, Math.floor(x)), d = Math.min(w - 2, Math.ceil(x + largura)), c = Math.max(1, Math.floor(base - corpo * 0.8)), b = Math.min(h - 2, Math.ceil(base + corpo * 0.25));
    if (d - e < 3 || b - c < 3) return false;
    const cores = new Map<number, { vezes: number; em: number }>();
    for (let py = c; py <= b; py++) for (let px = e; px <= d; px++) {
      const i = (py * w + px) * 4, chave = (sem[i]! >> 4 << 8) | (sem[i + 1]! >> 4 << 4) | sem[i + 2]! >> 4, cor = cores.get(chave);
      if (cor) cor.vezes++; else cores.set(chave, { vezes: 1, em: i });
    }
    const fundo = [...cores.values()].reduce((a, z) => (z.vezes > a.vezes ? z : a)).em, desenho = (i: number) => longe(sem, i, sem, fundo);
    const total = (d - e + 1) * (b - c + 1);
    let pintados = 0, toques = 0, cobertos = 0;
    for (let py = c; py <= b; py++) {
      const linha: number[] = [];
      for (let px = e; px <= d; px++) { const i = (py * w + px) * 4; if (desenho(i)) linha.push(i); }
      pintados += linha.length;
      // Sublinhado ou riscado: vai de ponta a ponta do texto. No meio da letra, uma linha que segue além dos dois lados é do desenho.
      if (linha.length > 0.6 * (d - e + 1)) {
        const fora = Math.round(corpo), segue = (px: number) => px > 0 && px < w && desenho((py * w + px) * 4);
        if (py > base - corpo * 0.05 || !(segue(e - fora) && segue(d + fora))) continue;
      }
      for (const i of linha) {
        // Um contorno da cor do fundo, posto em volta da letra, cobre o desenho e separa os dois.
        if (longe(com, i, sem, i)) { if (!longe(com, i, sem, fundo)) cobertos++; continue; }
        // A letra é o que muda entre as duas folhas e também se afasta do fundo: o contorno claro em volta dela não conta.
        if ([-4, 4, -w * 4, w * 4].some((v) => longe(com, i + v, sem, i + v) && longe(com, i + v, sem, fundo))) toques++;
      }
    }
    // Muita área pintada é foto, estampa ou texto sobre duas cores, e não um traço solto.
    return toques >= 4 && cobertos < toques && pintados < 0.35 * total;
  };
}
/** O que só dá para saber na folha pronta: o tamanho real de cada letra, o contraste com o que ficou atrás e o espaço vazio. */
export async function medir(numero: number): Promise<FolhaMedida> {
  const pagina = await aberto!.getPage(numero), base = pagina.getViewport({ scale: 1 }), escala = Math.min(200 / 72, Math.sqrt(12_000_000 / (base.width * base.height))), viewport = pagina.getViewport({ scale: escala });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
  await pagina.render({ canvas, viewport }).promise;
  const nua = document.createElement('canvas');
  nua.width = canvas.width; nua.height = canvas.height;
  await pagina.render({ canvas: nua, viewport, operationsFilter: (i, lista) => !ESCREVE.has(lista.fnArray[i]!) }).promise;
  const encosta = lerDesenhos(canvas, nua), pontos = lerPontos(canvas), semLetras = nua.getContext('2d')!.getImageData(0, 0, nua.width, nua.height).data, textos: TextoNaPagina[] = [], { items } = await pagina.getTextContent();
  for (const i of items) {
    if (!('str' in i) || !i.str.trim() || !i.width) continue;
    const [a, b, c, d, e, f] = i.transform as [number, number, number, number, number, number], corpo = Math.hypot(c, d), girado = Math.abs(b) > 0.02 * Math.abs(a) || a < 0;
    const [x, y] = viewport.convertToViewportPoint(e, f) as [number, number], l = i.width * escala, h = corpo * 0.72 * escala;
    const nome = pagina.commonObjs.has(i.fontName) ? String((pagina.commonObjs.get(i.fontName) as { name?: string } | null)?.name ?? '') : '';
    textos.push({
      texto: i.str, x: x / escala * MM, y: (y - h) / escala * MM, largura: i.width * MM, altura: corpo * 0.72 * MM, corpo,
      familia: nome.replace(/^[A-Z]{6}\+/, '').replace(/[-,].*$/, '') || 'sem nome',
      contraste: girado ? null : contrasteDaLetra(pontos.data, semLetras, canvas.width, canvas.height, { x0: x, y0: y - h, x1: x + l, y1: y }), ...(girado ? { girado } : encosta(x, y, l, corpo * escala) && { encostado: true }),
    });
  }
  const { de, ate } = pontos.vazio();
  pagina.cleanup();
  return { numero, largura: base.width * MM, altura: base.height * MM, textos, vazio: { de: de / escala * MM, ate: ate / escala * MM } };
}
