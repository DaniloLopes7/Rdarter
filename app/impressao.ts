import { BrowserWindow, session } from 'electron';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type * as Filtro from './filtro';

const isolamento = { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false };

function proteger(janela: BrowserWindow) {
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', e => e.preventDefault());
  janela.webContents.on('will-redirect', e => e.preventDefault());
  janela.webContents.on('will-frame-navigate', e => e.preventDefault());
}

/** Desenha cada página do PDF em PNG, em uma janela oculta e sem rede. */
export async function desenhar(pdf: Buffer, { dpi, aparar = false }: { dpi: number; aparar?: boolean }, sinal: AbortSignal) {
  const codigo = await readFile(join(__dirname, 'desenho.js'), 'utf8');
  sinal.throwIfAborted();
  const janela = new BrowserWindow({ show: false, webPreferences: { ...isolamento, session: semRede() } });
  const destruir = () => { if (!janela.isDestroyed()) janela.destroy(); };
  sinal.addEventListener('abort', destruir, { once: true });
  try {
    proteger(janela);
    await janela.loadURL('data:text/html,<meta charset=utf-8>');
    const chamar = <T>(texto: string): Promise<T> => janela.webContents.executeJavaScriptInIsolatedWorld(1004, [{ code: texto }]);
    const paginas = await chamar<number>(codigo + '\n;desenho.abrir(' + JSON.stringify(pdf.toString('base64')) + ')');
    const lista: { png: Buffer; larguraMm: number; alturaMm: number }[] = [];
    // Uma por vez: todas juntas passariam de um gigabyte em um documento grande.
    for (let numero = 1; numero <= paginas; numero++) {
      sinal.throwIfAborted();
      const f = await chamar<{ png: string; larguraMm: number; alturaMm: number }>('desenho.desenhar(' + JSON.stringify({ numero, dpi, aparar }) + ')');
      lista.push({ ...f, png: Buffer.from(f.png, 'base64') });
    }
    return lista;
  } finally {
    sinal.removeEventListener('abort', destruir);
    destruir();
  }
}
function semRede() {
  const isolada = session.fromPartition('desenho');
  isolada.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (pedido, responder) =>
    responder({ cancel: !/^(data:|blob:)/.test(pedido.url) }));
  return isolada;
}

async function filtrar<K extends keyof typeof Filtro>(
  acao: K, dados: Parameters<typeof Filtro[K]>[0], sinal?: AbortSignal,
): Promise<ReturnType<typeof Filtro[K]>> {
  const codigo = await readFile(join(__dirname, 'filtro.js'), 'utf8');
  sinal?.throwIfAborted();
  const isolada = session.fromPartition('limpeza');
  isolada.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (pedido, responder) =>
    responder({ cancel: !pedido.url.startsWith('data:text/html,') }));
  const janela = new BrowserWindow({ show: false, webPreferences: { ...isolamento, session: isolada } });
  const destruir = () => janela.destroy();
  sinal?.addEventListener('abort', destruir, { once: true });
  try {
    proteger(janela);
    const pagina = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'">`;
    await janela.loadURL('data:text/html,' + encodeURIComponent(pagina));
    return await janela.webContents.executeJavaScriptInIsolatedWorld(1001, [
      { code: codigo + '\n;filtro.' + acao + '(' + JSON.stringify(dados) + ')' },
    ]);
  } finally {
    sinal?.removeEventListener('abort', destruir);
    if (!janela.isDestroyed()) destruir();
  }
}
export const limpar = (html: string[], sinal?: AbortSignal) => filtrar('limpar', html, sinal);
export const limparUm = async (html: string) => (await limpar([html]))[0]!;
export const separar = (texto: string) => filtrar('separar', texto);

// Só o mundo isolado lê o DOM, inclusive as imagens nos elementos com shadow root.
const aguardar = `(async () => {
  function imagens(raiz) {
    const lista = [...raiz.querySelectorAll('img')];
    for (const no of raiz.querySelectorAll('*')) if (no.shadowRoot) lista.push(...imagens(no.shadowRoot));
    return lista;
  }
  // Uma imagem que não abre fica em branco. Quem precisa dela confere o arquivo antes de imprimir.
  await Promise.allSettled(imagens(document).map(async img => {
    img.loading = 'eager';
    await img.decode();
  }));
  document.body.getBoundingClientRect();
  await document.fonts.ready;
  return true;
})()`;

/** Páginas à espera da impressão. Vão pelo protocolo do app para a janela oculta não precisar ler o disco. */
const paginas = new Map<string, string>();
export function servirImpressao(endereco: string) {
  const html = paginas.get(endereco);
  return html === undefined ? new Response(null, { status: 404 })
    : new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export async function imprimir(html: string, sinal: AbortSignal) {
  sinal.throwIfAborted();
  const endereco = 'rdarter://impressao/' + randomUUID();
  paginas.set(endereco, html);
  const janela = new BrowserWindow({ show: false, webPreferences: { ...isolamento, javascript: false } });
  let demorou = false;
  const destruir = () => { if (!janela.isDestroyed()) janela.destroy(); };
  const limite = setTimeout(() => { demorou = true; destruir(); }, 60_000);
  sinal.addEventListener('abort', destruir, { once: true });
  try {
    proteger(janela);
    await janela.loadURL(endereco);
    await janela.webContents.executeJavaScriptInIsolatedWorld(1002, [{ code: aguardar }]);
    sinal.throwIfAborted();
    return await janela.webContents.printToPDF({
      preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true, generateDocumentOutline: true,
    });
  } catch (e) {
    throw demorou ? Error('O documento passou de um minuto para virar PDF.') : e;
  } finally {
    clearTimeout(limite);
    sinal.removeEventListener('abort', destruir);
    paginas.delete(endereco);
    destruir();
  }
}
