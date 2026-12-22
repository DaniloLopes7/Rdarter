import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
// @ts-expect-error O pacote não publica os tipos deste arquivo.
import * as trabalhador from 'pdfjs-dist/legacy/build/pdf.worker.mjs';

// Janela oculta sem outro processo: o PDF.js procura o trabalhador aqui antes de abrir um arquivo.
Object.assign(globalThis, { pdfjsWorker: trabalhador });
let aberto: PDFDocumentProxy | undefined;
export async function abrir(base64: string) {
  const dados = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  aberto = await getDocument({ data: dados, useWasm: false }).promise;
  return aberto.numPages;
}
/** PNG em base64 e a medida em milímetros. `aparar` tira o branco que sobra embaixo. */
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
  return { png: saida.toDataURL('image/png').slice(22), larguraMm: saida.width * mm, alturaMm: saida.height * mm };
}
