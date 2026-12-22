import { app, dialog, protocol } from 'electron';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gerarNaLinha } from './cli-pdf';
import { abrirApp } from './janela';
import { ESQUEMA } from './protocolo';

protocol.registerSchemesAsPrivileged([ESQUEMA]);

const SEM_ISOLAMENTO = 'O RDarter não abre sem a proteção que isola os projetos do resto do computador. No Ubuntu e no Debian, instale pelo arquivo .deb, que já configura essa proteção.';

const naLinha = process.argv.indexOf('--rdarter-pdf');
// O AppImage desliga o isolamento por conta própria quando o sistema não o permite.
if (app.commandLine.hasSwitch('no-sandbox') || process.env.ELECTRON_DISABLE_SANDBOX) {
  console.error(SEM_ISOLAMENTO);
  if (naLinha >= 0) app.exit(1);
  else void app.whenReady().then(() => dialog.showMessageBox({ type: 'error', title: 'RDarter', message: 'Não foi possível abrir o RDarter com segurança', detail: SEM_ISOLAMENTO, buttons: ['Fechar'] })).finally(() => app.exit(1));
} else if (naLinha >= 0) {
  // Perfil próprio: o app pode estar aberto, e dois processos não dividem a mesma pasta de dados.
  // Quem chama cria a pasta e a apaga depois: o Chromium ainda escreve nela ao terminar.
  app.setPath('userData', process.env.RDARTER_DADOS || mkdtempSync(join(tmpdir(), 'rdarter-linha-')));
  gerarNaLinha(process.argv.slice(naLinha + 1)).catch(e => {
    console.error(e instanceof Error ? e.message : String(e));
    return 1;
  }).then(codigo => app.exit(codigo));
} else {
  if (process.env.RDARTER_DADOS) app.setPath('userData', resolve(process.env.RDARTER_DADOS));
  if (process.env.RDARTER_DOCUMENTOS) app.setPath('documents', resolve(process.env.RDARTER_DOCUMENTOS));
  if (app.requestSingleInstanceLock()) void app.whenReady().then(abrirApp);
  else app.quit();
}
