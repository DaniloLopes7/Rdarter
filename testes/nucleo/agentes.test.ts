import { expect, it } from 'vitest';
import { AGENTES, ligacaoDoAgente, type Conexao } from '../../nucleo/agentes';

const linux: Conexao = { comando: '/home/ana/Meus apps/RDarter.AppImage', argumentos: ['mcp'], ambiente: {}, windows: false };
const windows: Conexao = { comando: 'C:\\Users\\Ana Lima\\RDarter\\RDarter.exe', argumentos: ['C:\\Users\\Ana Lima\\RDarter\\resources\\app.asar\\dist\\agentes\\servidor.cjs'], ambiente: { ELECTRON_RUN_AS_NODE: '1' }, windows: true };

it('o comando do Claude Code protege caminhos com espaço nos dois sistemas', () => {
  expect(ligacaoDoAgente('claude-code', linux).texto).toBe("claude mcp add rdarter --scope user -- '/home/ana/Meus apps/RDarter.AppImage' mcp");
  expect(ligacaoDoAgente('claude-code', { ...linux, comando: "/opt/d'água/rdarter" }).texto).toContain(`'/opt/d'\\''água/rdarter' mcp`);
  expect(ligacaoDoAgente('claude-code', { ...linux, comando: '/opt/RDarter/rdarter' }).texto).toBe('claude mcp add rdarter --scope user -- /opt/RDarter/rdarter mcp');
  expect(ligacaoDoAgente('claude-code', windows).texto).toBe(`claude mcp add rdarter --scope user -e ELECTRON_RUN_AS_NODE=1 -- "${windows.comando}" "${windows.argumentos[0]}"`);
});
it('os arquivos em JSON levam o mesmo servidor, e o do Copilot leva tipo e ferramentas', () => {
  for (const { valor } of AGENTES.filter(a => a.valor !== 'claude-code' && a.valor !== 'codex')) for (const c of [linux, windows]) {
    const { mcpServers } = JSON.parse(ligacaoDoAgente(valor, c).texto) as { mcpServers: Record<string, Record<string, unknown>> };
    expect(mcpServers.rdarter).toMatchObject({ command: c.comando, args: c.argumentos });
    expect(mcpServers.rdarter!.env).toEqual(c.windows ? c.ambiente : undefined);
  }
  expect(JSON.parse(ligacaoDoAgente('vs-code', linux).texto).mcpServers.rdarter).toMatchObject({ type: 'stdio', tools: ['*'] });
  expect(ligacaoDoAgente('claude-desktop', windows).onde).toContain('%APPDATA%\\Claude');
});
it('o TOML do Codex escapa as barras do Windows e aumenta o prazo', () => {
  const { texto } = ligacaoDoAgente('codex', windows);
  expect(texto).toContain('command = "C:\\\\Users\\\\Ana Lima\\\\RDarter\\\\RDarter.exe"');
  expect(texto).toContain('tool_timeout_sec = 600');
  expect(texto).toMatch(/\[mcp_servers\.rdarter\.env\]\nELECTRON_RUN_AS_NODE = "1"$/);
  expect(ligacaoDoAgente('codex', linux).texto).not.toContain('.env]');
});
