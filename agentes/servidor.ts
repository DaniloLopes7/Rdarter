import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pastaDeDados } from '../app/conexao';
import { pedirAoChromium } from './chromium';
import { criarServidor } from './ferramentas';
import { criarOficina } from './oficina';

// `rdarter mcp`. A saída padrão é a conversa com o agente: qualquer outra coisa escrita nela a quebraria.
console.log = console.info = console.debug = console.error;
const raiz = join(__dirname, '..'), dados = pastaDeDados(), { version } = JSON.parse(readFileSync(join(raiz, '../package.json'), 'utf8')) as { version: string };
const fim = new AbortController(), emCurso = new Set<Promise<unknown>>();
const oficina = criarOficina({
  raiz, dados, versao: version,
  chromium(trabalho, usar, sinal) {
    const vez = pedirAoChromium(raiz, { dados, documentos: homedir() }, trabalho, usar, sinal ? AbortSignal.any([sinal, fim.signal]) : fim.signal);
    emCurso.add(vez);
    void vez.catch(() => {}).finally(() => emCurso.delete(vez));
    return vez;
  },
});
const conversa = serveStdio(() => criarServidor(oficina, version), { onerror: e => console.error(e.message) });
/** Sair no meio de uma exportação deixaria o Chromium aberto e a pasta temporária no disco. */
async function sair() {
  if (fim.signal.aborted) return;
  fim.abort();
  oficina.encerrar();
  await Promise.race([Promise.allSettled([conversa.close(), ...emCurso]), new Promise(ok => setTimeout(ok, 5000))]);
  process.exit(0);
}
for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sinal, () => void sair());
// O agente fechou a conversa: sem isto, o R aberto manteria o processo vivo.
process.stdin.on('end', () => void sair()).on('close', () => void sair());
