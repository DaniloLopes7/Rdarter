// Gera o instalador do Windows, também no Linux e sem o Wine.
// O electron-builder roda o instalador uma vez só para obter o desinstalador. Fora do Windows isso pede o Wine.
// Ele tem um leitor que tira o desinstalador do arquivo, mas só o usa no macOS. Aqui, usamos sempre.
import { createRequire } from 'node:module';
import { access } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

const exigir = createRequire(import.meta.url);
const { build, Platform } = exigir('electron-builder');
if (process.platform !== 'win32') {
  const { UninstallerReader } = exigir('app-builder-lib/out/targets/nsis/nsisUtil');
  const { WineVmManager } = exigir('app-builder-lib/out/vm/WineVm');
  WineVmManager.prototype.exec = async instalador => {
    const saida = join(dirname(instalador), `${basename(instalador, 'exe')}__uninstaller.exe`);
    await UninstallerReader.exec(instalador, saida);
    await access(saida);
    return '';
  };
}
await build({ targets: Platform.WINDOWS.createTarget() });
