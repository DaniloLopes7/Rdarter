import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PedidoDeTrabalho, Trabalho } from '../app/pedido-de-trabalho';
import type { Resposta } from '../nucleo/contrato';
import { Falha } from '../app/disco';
import { encerrarArvore } from '../app/processos';

/** O executável do app instalado é o próprio Electron. No repositório, ele vem de node_modules. */
function programa(raiz: string): { comando: string; antes: string[] } {
  if (/app\.asar/.test(raiz)) return { comando: process.execPath, antes: [] };
  const electron: string = createRequire(join(raiz, 'app/main.cjs'))('electron');
  return { comando: electron, antes: [join(raiz, 'app/main.cjs')] };
}

/** Abre o Electron sem janela visível, espera a resposta e entrega o que ele gravou a `usar`, antes de apagar tudo. */
export async function pedirAoChromium<T, R>(raiz: string, pedido: Omit<PedidoDeTrabalho, 'trabalho'>, trabalho: Trabalho, usar: (valor: T) => R | Promise<R>, sinal?: AbortSignal): Promise<R> {
  sinal?.throwIfAborted();
  const lugar = await realpath(await mkdtemp(join(tmpdir(), 'rdarter-agente-')));
  try {
    const arquivo = join(lugar, 'pedido.json');
    await writeFile(arquivo, JSON.stringify({ ...pedido, trabalho } satisfies PedidoDeTrabalho), { mode: 0o600 });
    const { comando, antes } = programa(raiz), { ELECTRON_RUN_AS_NODE: _, ...ambiente } = process.env;
    const semTela = process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY;
    let erros = '';
    await new Promise<void>((ok, falhar) => {
      // A saída do agente é a conversa em JSON: nada do Chromium pode cair nela.
      const filho = spawn(comando, [...(semTela ? ['--ozone-platform=headless'] : []), ...antes, '--rdarter-agente', arquivo], { stdio: ['ignore', 'ignore', 'pipe'], env: ambiente, windowsHide: true, detached: process.platform !== 'win32' });
      const parar = () => { encerrarArvore(filho); falhar(new Falha('O pedido foi cancelado.', 'cancelado')); };
      sinal?.addEventListener('abort', parar, { once: true });
      filho.stderr.setEncoding('utf8').on('data', (t: string) => { erros = (erros + t).slice(-4096); });
      filho.once('error', falhar);
      filho.once('close', () => { sinal?.removeEventListener('abort', parar); ok(); });
    });
    const texto = await readFile(join(lugar, 'resposta.json'), 'utf8').catch(() => { throw new Falha('O RDarter não conseguiu abrir o Chromium, que limpa o HTML e monta as páginas.', undefined, erros.trim()); });
    const r = JSON.parse(texto) as Resposta<T>;
    if (!r.ok) throw new Falha(r.mensagem, r.codigo, r.detalhes);
    return await usar(r.valor);
  } finally { await rm(lugar, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {}); }
}
