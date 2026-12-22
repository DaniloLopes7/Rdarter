import { _electron, type ElectronApplication, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { PonteRDarter, EventoDoPdf, EventoDeResultado, Resposta } from '../../../nucleo/contrato';

declare global { interface Window { eventosDoPdf: EventoDoPdf[]; eventosDoR: EventoDeResultado[]; rdarter?: PonteRDarter } }

/** Precisa do que `npm run build` gera e de uma tela. Sem isso os testes são pulados, com aviso. */
export const semElectron = !existsSync(resolve('dist/app/main.cjs')) ? 'falta rodar npm run build'
  : process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY ? 'não há tela' : '';
if (semElectron) console.warn('\n*** Testes do Electron PULADOS: ' + semElectron + ' ***\n');

export interface Aberto { app: ElectronApplication; janela: Page; problemas: string[]; saida: string[]; fechar(): Promise<void> }
export async function novaBase() {
  const base = await mkdtemp(join(tmpdir(), 'rdarter-electron-'));
  await mkdir(join(base, 'documentos'));
  return { base, projetos: join(base, 'documentos/RDarter'), apagar: () => rm(base, { recursive: true, force: true, maxRetries: 3 }) };
}
export async function abrirApp(base: string, ambiente: Record<string, string> = {}): Promise<Aberto> {
  const app = await _electron.launch({ args: ['.'], chromiumSandbox: true, // Sem isto o Playwright desliga o isolamento do Chromium.
    env: { ...process.env as Record<string, string>, RDARTER_DADOS: join(base, 'dados'), RDARTER_DOCUMENTOS: join(base, 'documentos'), ...ambiente } });
  const problemas: string[] = [], saida: string[] = [];
  app.process().stderr?.on('data', d => saida.push(String(d)));
  const janela = await app.firstWindow();
  janela.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') problemas.push(m.text()); });
  janela.on('pageerror', e => problemas.push(e.message));
  // Nada chega ao sistema da pessoa: lixeira, programas e janelas de escolha são trocados.
  await app.evaluate(({ shell, dialog }) => {
    const g = globalThis as unknown as { pedidos: [string, unknown][]; escolhas: string[][]; respostas: number[] };
    g.pedidos = []; g.escolhas = []; g.respostas = [];
    shell.trashItem = async c => { g.pedidos.push(['lixeira', c]); await process.getBuiltinModule('node:fs/promises').rm(c, { recursive: true }); };
    shell.openPath = async c => { g.pedidos.push(['abrir', c]); return ''; };
    shell.showItemInFolder = c => { g.pedidos.push(['mostrar', c]); };
    shell.openExternal = async c => { g.pedidos.push(['navegador', c]); };
    dialog.showOpenDialog = (async () => { const filePaths = g.escolhas.shift() ?? []; return { canceled: !filePaths.length, filePaths }; }) as typeof dialog.showOpenDialog;
    dialog.showMessageBox = (async (...a: unknown[]) => { g.pedidos.push(['mensagem', (a.at(-1) as { message: string }).message]); return { response: g.respostas.shift() ?? 0, checkboxChecked: false }; }) as typeof dialog.showMessageBox;
  });
  await janela.waitForSelector('#raiz *', { timeout: 20_000 });
  await janela.evaluate(() => {
    window.eventosDoPdf = []; window.eventosDoR = [];
    window.rdarter!.pdf.aoAvancar(e => window.eventosDoPdf.push(e));
    window.rdarter!.r.aoReceberResultado(e => window.eventosDoR.push(e));
  });
  const processo = app.process();
  return { app, janela, problemas, saida, async fechar() {
    if (processo.exitCode !== null || processo.signalCode !== null) return;
    const saiu = new Promise<void>(f => processo.once('exit', () => f()));
    await app.evaluate(({ BrowserWindow }) => { for (const w of BrowserWindow.getAllWindows()) w.destroy(); }).catch(() => {});
    await saiu;
  } };
}
/** Fecha como a pessoa, pelo botão da janela, e espera o processo terminar. */
export async function fecharComoPessoa({ app }: Aberto) {
  const processo = app.process(), saiu = new Promise<void>(f => processo.once('exit', () => f()));
  await clicarEmFechar(app);
  await saiu;
}
export const clicarEmFechar = (app: ElectronApplication) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close()).catch(() => {});
export const pedidos = (app: ElectronApplication) => app.evaluate(() => (globalThis as unknown as { pedidos: [string, unknown][] }).pedidos);
export const escolher = (app: ElectronApplication, ...arquivos: string[]) => app.evaluate((_, a) => { (globalThis as unknown as { escolhas: string[][] }).escolhas.push(a); }, arquivos);
export function valor<T>(r: Resposta<T>): T { if (!r.ok) throw Error(r.mensagem + ' ' + (r.detalhes ?? '')); return r.valor; }
export async function ate(f: () => Promise<unknown> | unknown, prazo = 10_000) {
  const fim = Date.now() + prazo;
  while (!await f()) { if (Date.now() > fim) throw Error('Não aconteceu no prazo: ' + f); await new Promise(r => setTimeout(r, 40)); }
}
