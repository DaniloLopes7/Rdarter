import { app, dialog, protocol } from 'electron';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { gerarNaLinha } from './cli-pdf';
import { abrirApp } from './janela';
import { ESQUEMA } from './protocolo';
import { trabalhar } from './trabalho';

protocol.registerSchemesAsPrivileged([ESQUEMA]);

const SEM_ISOLAMENTO = 'O RDarter não abre sem a proteção que isola os projetos do resto do computador. No Ubuntu e no Debian, instale pelo arquivo .deb, que já configura essa proteção.';

const naLinha = process.argv.indexOf('--rdarter-pdf'), doAgente = process.argv.indexOf('--rdarter-agente');
/** `rdarter mcp`: o que os agentes de IA chamam quando o app é um AppImage. */
const mcp = process.argv.slice(app.isPackaged ? 1 : 2).find(a => !a.startsWith('-')) === 'mcp';
const semJanela = naLinha >= 0 || doAgente >= 0 || mcp;
// O AppImage desliga o isolamento por conta própria quando o sistema não o permite.
if (app.commandLine.hasSwitch('no-sandbox') || process.env.ELECTRON_DISABLE_SANDBOX) {
  console.error(SEM_ISOLAMENTO);
  if (semJanela) app.exit(1);
  else void app.whenReady().then(() => dialog.showMessageBox({ type: 'error', title: 'RDarter', message: 'Não foi possível abrir o RDarter com segurança', detail: SEM_ISOLAMENTO, buttons: ['Fechar'] })).finally(() => app.exit(1));
} else if (naLinha >= 0) {
  // Perfil próprio: o app pode estar aberto, e dois processos não dividem a mesma pasta de dados.
  // Quem chama cria a pasta e a apaga depois: o Chromium ainda escreve nela ao terminar.
  app.setPath('userData', process.env.RDARTER_DADOS || mkdtempSync(join(tmpdir(), 'rdarter-linha-')));
  gerarNaLinha(process.argv.slice(naLinha + 1)).catch(e => {
    console.error(e instanceof Error ? e.message : String(e));
    return 1;
  }).then(codigo => app.exit(codigo));
} else if (doAgente >= 0) {
  const pedido = process.argv[doAgente + 1]!;
  // O perfil do Chromium fica com o pedido, e quem chamou apaga os dois.
  app.setPath('userData', join(dirname(pedido), 'perfil'));
  trabalhar(pedido).catch(e => { console.error(String(e)); return 1; }).then(codigo => app.exit(codigo));
} else if (mcp) {
  // O servidor precisa só do Node, e o app instalado traz um. A conversa com o agente passa direto pela entrada e pela saída.
  const servidor = spawn(process.execPath, [join(__dirname, '../agentes/servidor.cjs')], {
    stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', RDARTER_DADOS: process.env.RDARTER_DADOS ?? app.getPath('userData') },
  });
  for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sinal, () => servidor.kill(sinal));
  servidor.once('error', e => { console.error('O servidor dos agentes não abriu: ' + e.message); app.exit(1); });
  servidor.once('exit', codigo => app.exit(codigo ?? 1));
} else {
  if (process.env.RDARTER_DADOS) app.setPath('userData', resolve(process.env.RDARTER_DADOS));
  if (process.env.RDARTER_DOCUMENTOS) app.setPath('documents', resolve(process.env.RDARTER_DOCUMENTOS));
  if (app.requestSingleInstanceLock()) void app.whenReady().then(abrirApp);
  else app.quit();
}
