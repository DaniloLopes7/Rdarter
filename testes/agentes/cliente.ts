import { spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';

export interface Resposta { content: { type: string; text?: string; data?: string; mimeType?: string }[]; isError?: boolean }
/** Um agente de mentira: fala o protocolo pela entrada e pela saída do processo, sem biblioteca no meio. */
export async function conectar(comando: string, argumentos: string[], env: NodeJS.ProcessEnv) {
  const filho: ChildProcess = spawn(comando, argumentos, { env, stdio: ['pipe', 'pipe', 'pipe'] }), espera = new Map<number, (r: { result?: unknown; error?: { message: string } }) => void>(), avisos: { method: string; params: Record<string, unknown> }[] = [];
  let erros = '', ultimo = 0;
  const lixo: string[] = [];
  filho.stderr!.setEncoding('utf8').on('data', (t: string) => { erros += t; });
  const saiu = new Promise<number | null>(ok => filho.once('exit', ok));
  createInterface({ input: filho.stdout! }).on('line', linha => {
    let m: { id?: number; method?: string; result?: unknown; params?: Record<string, unknown> };
    try { m = JSON.parse(linha); } catch { lixo.push(linha); return; }
    if (m.id !== undefined && espera.has(m.id)) { espera.get(m.id)!(m); espera.delete(m.id); }
    else if (m.method) avisos.push({ method: m.method, params: m.params ?? {} });
  });
  const mandar = (m: object) => filho.stdin!.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
  const pedir = <T>(method: string, params: object = {}) => new Promise<T>((ok, falhar) => {
    const id = ++ultimo;
    espera.set(id, r => r.error ? falhar(Error(r.error.message)) : ok(r.result as T));
    void saiu.then(c => falhar(Error(`O servidor saiu com ${c}. ${erros}`)));
    mandar({ id, method, params });
  });
  const inicio = await pedir<{ serverInfo: { name: string; version: string }; instructions: string }>('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'teste', version: '1' } });
  mandar({ method: 'notifications/initialized' });
  return {
    inicio, avisos, lixo, pedir, mandar, saiu, ultimoId: () => ultimo, erros: () => erros,
    usar: (name: string, args: object = {}, meta?: object) => pedir<Resposta>('tools/call', { name, arguments: args, ...(meta && { _meta: meta }) }),
    fechar: async () => { filho.stdin!.end(); return saiu; },
    matar: (sinal: NodeJS.Signals) => filho.kill(sinal),
  };
}
export const lido = (r: Resposta) => { if (r.isError) throw Error(r.content[0]!.text); return JSON.parse(r.content[0]!.text!); };
