import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';
import { conexao, pastaDeDados } from '../../app/conexao';
import { criarConfiguracoes, validarConfiguracoes } from '../../app/configuracoes';
import { criarDisco } from '../../app/projetos';
import { projeto } from '../nucleo/base';

async function pastaNova() {
  const p = await mkdtemp(join(tmpdir(), 'rdarter-'));
  onTestFinished(() => rm(p, { recursive: true, force: true }));
  return p;
}
const base = { instalado: true, executavel: '/opt/RDarter/rdarter', raiz: '/opt/RDarter/resources/app.asar/dist', dados: '/d', padrao: '/d' };
it('cada instalação tem o seu comando', () => {
  expect(conexao({ ...base, plataforma: 'linux' })).toEqual({ comando: '/opt/RDarter/rdarter', argumentos: [join(base.raiz, 'agentes/servidor.cjs')], ambiente: { ELECTRON_RUN_AS_NODE: '1' }, windows: false });
  // O executável do AppImage fica em uma pasta que some quando ele fecha.
  expect(conexao({ ...base, plataforma: 'linux', appimage: '/home/ana/RDarter.AppImage' })).toMatchObject({ comando: '/home/ana/RDarter.AppImage', argumentos: ['mcp', '--ozone-platform=headless'], ambiente: {} });
  expect(conexao({ ...base, plataforma: 'win32', executavel: 'C:\\RDarter.exe', dados: 'E:\\dados' })).toMatchObject({ comando: 'C:\\RDarter.exe', argumentos: [join(base.raiz, 'agentes/servidor.cjs')], ambiente: { ELECTRON_RUN_AS_NODE: '1', RDARTER_DADOS: 'E:\\dados' }, windows: true });
  expect(conexao({ ...base, plataforma: 'linux', instalado: false })).toMatchObject({ comando: 'node', argumentos: [join(base.raiz, 'agentes/servidor.cjs')] });
});
it('o servidor acha a mesma pasta de dados do app', () => {
  expect(pastaDeDados({}, 'linux', '/home/ana')).toBe(join('/home/ana', '.config', 'rdarter'));
  expect(pastaDeDados({ XDG_CONFIG_HOME: '/x' }, 'linux', '/home/ana')).toBe(join('/x', 'rdarter'));
  expect(pastaDeDados({ APPDATA: '/a' }, 'win32', '/home/ana')).toBe(join('/a', 'rdarter'));
  expect(pastaDeDados({ RDARTER_DADOS: '/outra' }, 'linux', '/home/ana')).toBe('/outra');
});
it('os agentes começam desligados, e um valor estranho não liga a chave', async () => {
  const dados = await pastaNova(), { configuracoes, obter } = await criarConfiguracoes(dados, dados, async () => []);
  expect(obter().agentes).toBeUndefined();
  expect(validarConfiguracoes({ ...obter(), agentes: 'sim' })).toBe(false);
  expect(await configuracoes.salvar({ ...obter(), agentes: true })).toMatchObject({ ok: true, valor: { agentes: true } });
});
it('quem só lê as configurações não cria pasta nem conserta o arquivo', async () => {
  const dados = await pastaNova();
  await criarConfiguracoes(dados, dados, async () => [], true);
  expect(await readdir(dados)).toEqual([]);
  await writeFile(join(dados, 'configuracoes.json'), '{');
  await expect(criarConfiguracoes(dados, dados, async () => [], true)).rejects.toThrow('Não consegui ler as configurações');
  expect(await readdir(dados)).toEqual(['configuracoes.json']);
  expect(await readFile(join(dados, 'configuracoes.json'), 'utf8')).toBe('{');
});
it('a marca de um projeto só sai para quem o abriu, e muda com o arquivo', async () => {
  const dados = await pastaNova(), disco = () => criarDisco({ dados, documentos: dados, lixeira: async () => {}, escolher: async () => [], abrirPasta: async () => {}, limpar: async t => t, separar: async html => ({ html, titulo: null, css: '' }) });
  const um = await disco(), dois = await disco(), criado = await um.projeto.criar(projeto());
  if (!criado.ok) throw Error(criado.mensagem);
  const { pasta, marca } = criado.valor;
  expect(await um.projeto.marca(pasta)).toEqual({ ok: true, valor: marca });
  expect(await dois.projeto.marca(pasta)).toMatchObject({ ok: false });
  await writeFile(join(pasta, 'projeto.json'), JSON.stringify({ ...projeto(), titulo: 'Outro' }));
  const depois = await um.projeto.marca(pasta);
  expect(depois.ok && depois.valor !== marca).toBe(true);
});
