import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Conexao } from '../nucleo/agentes';

/** Onde o app guarda as configurações. É a pasta `userData` do Electron, que o Node sozinho não informa. */
export function pastaDeDados(ambiente: NodeJS.ProcessEnv = process.env, plataforma: NodeJS.Platform = process.platform, casa = homedir()) {
  if (ambiente.RDARTER_DADOS) return ambiente.RDARTER_DADOS;
  return join(plataforma === 'win32' ? ambiente.APPDATA || join(casa, 'AppData', 'Roaming') : ambiente.XDG_CONFIG_HOME || join(casa, '.config'), 'rdarter');
}

interface Instalacao { plataforma: NodeJS.Platform; instalado: boolean; executavel: string; appimage?: string; raiz: string; dados: string; padrao: string }
/**
 * O comando que o agente chama. O servidor roda no Node que vem dentro do app: não abre o Chromium, não precisa de tela e, no Windows, conversa pelo terminal, o que o RDarter.exe não faz.
 * O AppImage abre em uma pasta que muda a cada vez, e o caminho do servidor não valeria: nele, o próprio app com `mcp` repassa a conversa.
 */
export function conexao({ plataforma, instalado, executavel, appimage, raiz, dados, padrao }: Instalacao): Conexao {
  const windows = plataforma === 'win32', ambiente: Record<string, string> = dados === padrao ? {} : { RDARTER_DADOS: dados }, servidor = join(raiz, 'agentes/servidor.cjs');
  if (!instalado) return { comando: 'node', argumentos: [servidor], ambiente, windows };
  if (appimage) return { comando: appimage, argumentos: ['mcp', '--ozone-platform=headless'], ambiente, windows };
  return { comando: executavel, argumentos: [servidor], ambiente: { ELECTRON_RUN_AS_NODE: '1', ...ambiente }, windows };
}
