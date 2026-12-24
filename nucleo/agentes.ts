/** Como abrir o servidor dos agentes neste computador. */
export interface Conexao { comando: string; argumentos: string[]; ambiente: Record<string, string>; windows: boolean }

export const AGENTES = [
  { valor: 'claude-code', rotulo: 'Claude Code' }, { valor: 'claude-desktop', rotulo: 'Claude Desktop' }, { valor: 'codex', rotulo: 'Codex' }, { valor: 'cursor', rotulo: 'Cursor' },
  { valor: 'vs-code', rotulo: 'VS Code' }, { valor: 'gemini', rotulo: 'Gemini CLI' }, { valor: 'outro', rotulo: 'Outro' },
] as const;
export type Agente = (typeof AGENTES)[number]['valor'];

/** Entre aspas só quando precisa. O PowerShell e o Prompt de Comando não entendem a aspa simples do Linux do mesmo jeito. */
const naLinha = (t: string, windows: boolean) => (/^[\w@%+=:,./-]+$/.test(t) || (windows && /^[\w@+=:,./\\-]+$/.test(t)) ? t : windows ? `"${t}"` : `'${t.replaceAll("'", `'\\''`)}'`);
const json = (v: unknown) => JSON.stringify(v, null, 2);

/** O que copiar para cada programa, e onde colar. Cada um guarda a lista de servidores do seu jeito. */
export function ligacaoDoAgente(agente: Agente, { comando, argumentos, ambiente, windows }: Conexao): { onde: string; texto: string } {
  const env = Object.keys(ambiente).length ? { env: ambiente } : {}, servidor = { command: comando, args: argumentos, ...env }, comum = json({ mcpServers: { rdarter: servidor } });
  const junte = 'Se o arquivo já tem outros servidores, junte só a parte rdarter.';
  switch (agente) {
    case 'claude-code': return {
      onde: 'Rode no terminal, uma vez:',
      texto: ['claude mcp add rdarter --scope user', ...Object.entries(ambiente).map(([k, v]) => '-e ' + naLinha(`${k}=${v}`, windows)), '--', ...[comando, ...argumentos].map(t => naLinha(t, windows))].join(' '),
    };
    case 'claude-desktop': return { onde: `Cole em ${windows ? '%APPDATA%\\Claude\\claude_desktop_config.json' : '~/.config/Claude/claude_desktop_config.json'} e abra o Claude de novo. ${junte}`, texto: comum };
    // O padrão do Codex desiste depois de um minuto, e um documento grande demora mais.
    case 'codex': return {
      onde: 'Cole no fim de ~/.codex/config.toml e abra o Codex de novo.',
      texto: ['[mcp_servers.rdarter]', `command = ${JSON.stringify(comando)}`, `args = [${argumentos.map(a => JSON.stringify(a)).join(', ')}]`, 'startup_timeout_sec = 30', 'tool_timeout_sec = 600',
        ...(env.env ? ['', '[mcp_servers.rdarter.env]', ...Object.entries(ambiente).map(([k, v]) => `${k} = ${JSON.stringify(v)}`)] : [])].join('\n'),
    };
    case 'cursor': return { onde: `Cole em ~/.cursor/mcp.json. ${junte}`, texto: comum };
    case 'vs-code': return { onde: `Cole em ~/.copilot/mcp-config.json, que o Copilot lê no VS Code e no terminal. ${junte}`, texto: json({ mcpServers: { rdarter: { type: 'stdio', ...servidor, tools: ['*'] } } }) };
    case 'gemini': return { onde: `Cole em ~/.gemini/settings.json. ${junte}`, texto: comum };
    case 'outro': return { onde: 'O servidor usa o protocolo MCP pela entrada e saída padrão (stdio). A maioria dos programas aceita este formato:', texto: comum };
  }
}
