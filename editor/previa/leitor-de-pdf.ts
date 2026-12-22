import { getDocument, PDFWorker, RenderingCancelledException, type PDFDocumentProxy } from 'pdfjs-dist';
import Trabalhador from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';

export interface PdfAberto {
  paginas: number;
  /** Medidas da folha em px de tela a 100%. */
  largura: number; altura: number;
  /** Desenha a página com `largura` pontos reais. `null` se foi cancelado. */
  desenhar(numero: number, largura: number): { pronto: Promise<HTMLCanvasElement | null>; cancelar(): void };
  fechar(): void;
}
export interface LeitorDePdf { abrir(dados: Uint8Array): Promise<PdfAberto>; fechar(): void }

// Folha A3 a 200% em tela de alta densidade passaria de 100 MB por página.
const PONTOS_NO_MAXIMO = 12_000_000;

/** Um leitor por visita à Prévia: fechar encerra o processo auxiliar e devolve a memória. */
export function criarLeitor(): LeitorDePdf {
  // O tipo publicado pelo PDF.js só aceita `null` em `port`, mas a documentação e o código pedem o Worker.
  const porta = new Trabalhador(), trabalhador = new PDFWorker({ port: porta as unknown as null });
  return {
    async abrir(dados) {
      // Sem WebAssembly: a política de conteúdo o bloqueia, e o PDF do Chromium não usa os formatos que precisam dele.
      const tarefa = getDocument({ data: dados, worker: trabalhador, useWasm: false }), doc = await tarefa.promise;
      const { width, height } = (await doc.getPage(1)).getViewport({ scale: 96 / 72 });
      return {
        paginas: doc.numPages, largura: width, altura: height,
        desenhar: (numero, largura) => desenhar(doc, numero, largura),
        fechar: () => void tarefa.destroy(),
      };
    },
    fechar() { trabalhador.destroy(); porta.terminate(); },
  };
}

function desenhar(doc: PDFDocumentProxy, numero: number, largura: number) {
  let cancelado = false, parar = () => {};
  const pronto = (async () => {
    const pagina = await doc.getPage(numero);
    if (cancelado) return null;
    const base = pagina.getViewport({ scale: 1 });
    const escala = Math.min(largura / base.width, Math.sqrt(PONTOS_NO_MAXIMO / (base.width * base.height))), viewport = pagina.getViewport({ scale: escala });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
    const tarefa = pagina.render({ canvas, viewport });
    parar = () => tarefa.cancel();
    try { await tarefa.promise; } catch (e) {
      canvas.width = 0;
      if (cancelado || e instanceof RenderingCancelledException) return null;
      throw e;
    }
    // Solta as imagens e as instruções da página: o desenho pronto é o que fica.
    pagina.cleanup();
    return canvas;
  })();
  return { pronto, cancelar() { cancelado = true; parar(); } };
}
