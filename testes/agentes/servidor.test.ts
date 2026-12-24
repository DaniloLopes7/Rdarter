import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EXEMPLO_DE_DESIGN } from '../../agentes/design';
import { EXEMPLOS, GUIA, INSTRUCOES } from '../../agentes/guia';
import { aplicarEdicoes, type Edicao } from '../../nucleo/edicoes';
import { ELEMENTOS_DO_APP } from '../../nucleo/prontos';
import { montarQuadro } from '../../nucleo/montar-quadro';
import { PECAS } from '../../nucleo/pecas';
import { FONTES_DO_APP } from '../../nucleo/fontes';
import { revisar } from '../../nucleo/revisao';
import type { Projeto } from '../../nucleo/tipos';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { conectar, lido } from './cliente';
import { instalar, pastaDeTeste } from './base';

describe('servidor de verdade, pela entrada e pela saída', () => {
  let agente: Awaited<ReturnType<typeof conectar>>, casa: Awaited<ReturnType<typeof instalar>>, servidor: string;
  beforeAll(async () => {
    const pacote = await pastaDeTeste('servidor');
    servidor = join(pacote, 'dist/agentes/servidor.cjs');
    await writeFile(join(pacote, 'package.json'), '{"version":"9.9.9"}');
    await build({ entryPoints: ['agentes/servidor.ts'], outfile: servidor, bundle: true, platform: 'node', format: 'cjs', logLevel: 'error', external: ['electron'] });
    // O app instalado roda o servidor só com o Node, e nele o módulo electron não existe.
    expect(await readFile(servidor, 'utf8')).not.toContain('require("electron")');
    casa = await instalar();
    agente = await conectar(process.execPath, [servidor], { ...process.env, RDARTER_DADOS: casa.dados });
  }, 30_000);
  afterAll(() => agente.fechar());

  it('apresenta as ferramentas, sem nenhuma que exclua projetos', async () => {
    expect(agente.inicio.serverInfo).toMatchObject({ name: 'rdarter', version: '9.9.9' });
    expect(agente.inicio.instructions).toContain('listar_projetos');
    const { tools } = await agente.pedir<{ tools: { name: string; description: string; inputSchema: { type: string; additionalProperties: boolean }; annotations: { readOnlyHint: boolean } }[] }>('tools/list');
    expect(tools.map(t => t.name)).toEqual(['guia', 'situacao', 'listar_projetos', 'ler_projeto', 'criar_projeto', 'editar_projeto', 'testar', 'ver_paginas', 'exportar', 'importar_imagem', 'listar_elementos', 'ler_elemento', 'salvar_elemento', 'ver_elemento']);
    for (const t of tools) {
      expect(t.inputSchema).toMatchObject({ type: 'object', additionalProperties: false });
      expect(t.annotations.readOnlyHint, t.name).toBe(/^(guia|situacao|listar|ler|ver)/.test(t.name));
    }
  });
  it('cria, edita e lê um projeto', async () => {
    const criado = lido(await agente.usar('criar_projeto', { titulo: 'Notas', edicoes: [{ acao: 'inserir_bloco', bloco: { tipo: 'codigo', r: 'mean(1:3)' } }, { acao: 'inserir_elemento', nome: 'citacao' }] }));
    expect(criado.novos).toEqual(['b1', 'b2']);
    const inteiro = lido(await agente.usar('ler_projeto', { pasta: criado.pasta })), so = lido(await agente.usar('ler_projeto', { pasta: criado.pasta, blocos: ['b2'] }));
    expect(inteiro).toMatchObject({ titulo: 'Notas', marca: criado.marca, secoes: [{ id: 's1', blocos: [{ id: 'b1', ultimoTeste: 'sem teste' }, { id: 'b2' }] }] });
    // A cópia do elemento só vem quando o agente pede o bloco.
    expect(inteiro.secoes[0].blocos[1].copia).toBeUndefined();
    expect(so.secoes[0].blocos).toMatchObject([{ id: 'b2', copia: { html: expect.any(String) } }]);
    expect(lido(await agente.usar('listar_projetos'))).toMatchObject([{ titulo: 'Notas', blocosR: 1 }]);
  });
  it('um erro vira resposta que o agente lê, e o servidor continua', async () => {
    const fora = await agente.usar('ler_projeto', { pasta: '/etc' }), errado = await agente.usar('exportar', { pasta: '/x', formato: 'gif' });
    expect(fora).toMatchObject({ isError: true, content: [{ text: expect.stringContaining('fora das pastas confiáveis') }] });
    expect(errado.isError).toBe(true);
    await casa.configurar({ agentes: false });
    expect(await agente.usar('listar_projetos')).toMatchObject({ isError: true, content: [{ text: expect.stringContaining('na seção Agentes de IA') }] });
    expect((await agente.usar('guia', { assunto: 'elementos' })).content[0]!.text).toContain('Gráfico de barras');
    await casa.configurar({ agentes: true });
    expect((await agente.usar('listar_projetos')).isError).toBeFalsy();
    expect(agente.lixo).toEqual([]);
  });
  it('sai quando o agente fecha a conversa ou manda parar', async () => {
    const outro = await conectar(process.execPath, [servidor], { ...process.env, RDARTER_DADOS: casa.dados });
    expect(await outro.fechar()).toBe(0);
    const mais = await conectar(process.execPath, [servidor], { ...process.env, RDARTER_DADOS: casa.dados });
    mais.matar('SIGTERM');
    expect(await mais.saiu).toBe(0);
  }, 20_000);
});

describe('guia', () => {
  const vazio: Projeto = { formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos: [] }] };
  const fazer = (...e: readonly unknown[]) => aplicarEdicoes(vazio, structuredClone(e) as unknown as Edicao[], ELEMENTOS_DO_APP);
  it('todo exemplo do guia funciona como está escrito', () => {
    for (const bloco of EXEMPLOS.blocos) expect(fazer({ acao: 'inserir_bloco', bloco })).toMatchObject({ novos: ['b1'], avisos: [] });
    expect(fazer({ acao: 'inserir_secao', modo: 'livre' }, { acao: 'inserir_bloco', bloco: EXEMPLOS.livre }).novos).toHaveLength(2);
    expect(fazer(...EXEMPLOS.edicoes)).toMatchObject({ avisos: [], projeto: { titulo: 'Relatório de vendas' } });
    const { html } = montarQuadro(structuredClone(EXEMPLOS.elemento) as unknown as Parameters<typeof montarQuadro>[0]);
    expect(html).toContain('data-quadro');
  });
  it('o exemplo de design funciona como está escrito e não tem nada para a revisão apontar', async () => {
    const { oficina } = await instalar(), nomes: string[] = [];
    for (const e of EXEMPLO_DE_DESIGN.elementos) { const r = await oficina.salvarElemento(e); expect(r.avisos).toEqual([]); nomes.push(r.elemento.nome); }
    const { projeto, avisos } = await oficina.criarProjeto(EXEMPLO_DE_DESIGN.projeto.titulo, EXEMPLO_DE_DESIGN.projeto.edicoes).then(async r => ({ avisos: r.avisos, projeto: (await oficina.lerProjeto(r.pasta)).projeto }));
    expect(avisos).toEqual([]);
    expect(revisar(projeto, [], {})).toEqual({ corrigir: [], melhorar: [] });
    for (const e of EXEMPLO_DE_DESIGN.elementos) expect(GUIA.design).toContain(e.r ?? e.html);
    expect(projeto.secoes.flatMap(s => s.blocos).filter(b => 'modelo' in b).map(b => (b as { modelo: string }).modelo)).toEqual(['rio-abertura', 'rio-colunas', 'rio-medida']);
    expect(nomes.sort()).toEqual(['rio-abertura', 'rio-colunas', 'rio-medida']);
  });
  it('o guia de design traz cada fonte com os pesos que ela tem', () => {
    for (const f of FONTES_DO_APP) expect(GUIA.design).toContain(`${f.nome} (${f.pesos.join(', ')})`);
  });
  it('as instruções cabem no que os programas leem, que é 2 KB', () => {
    expect(Buffer.byteLength(INSTRUCOES)).toBeLessThanOrEqual(2048);
    expect(INSTRUCOES).toContain('guia design');
  });
  it('cita todas as peças da tela e todas as edições', () => {
    for (const p of PECAS) expect(GUIA.elementos).toContain(`- ${p.nome}`);
    for (const a of ['inserir_bloco', 'mudar_bloco', 'mover_bloco', 'remover_bloco', 'mudar_secao', 'remover_secao', 'mudar_documento', 'inserir_secao', 'inserir_elemento']) expect(GUIA.projeto).toContain(a);
  });
});
