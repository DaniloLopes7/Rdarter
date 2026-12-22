import { mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { criarDisco, type Escolha } from '../../app/projetos';
import type { Resposta } from '../../nucleo/contrato';
import type { ModeloDePagina } from '../../nucleo/tipos';
import { projeto } from '../nucleo/base';

const lora = 'node_modules/@fontsource/lora/files/lora-latin-400-normal.woff2';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
async function iniciar() {
  const dados = await realpath(await mkdtemp(join(tmpdir(), 'rdarter-'))), escolhas: Partial<Record<Escolha, string[]>> = {};
  const disco = await criarDisco({
    dados, documentos: dados, escolher: async q => escolhas[q] ?? [], abrirPasta: async () => {}, lixeira: async c => { await rm(c); },
    limpar: async t => t.map(x => x.replace(/ onclick="[^"]*"/g, '')), separar: async html => ({ html, titulo: null, css: '' }),
  });
  const novo = async (titulo = 'Aula') => valor(await disco.projeto.criar({ ...projeto(), titulo })).pasta;
  return { disco, dados, escolhas, novo };
}
function valor<T>(r: Resposta<T>): T { if (!r.ok) throw Error(r.mensagem); return r.valor; }

it('importa a fonte para dentro do projeto e recusa o que não é fonte', async () => {
  const { disco, escolhas, novo } = await iniciar(), pasta = await novo();
  expect(valor(await disco.projeto.importarFonte(pasta))).toBe(null);
  escolhas.fonte = [lora];
  const f = valor(await disco.projeto.importarFonte(pasta))!;
  expect(f).toMatchObject({ nome: 'Lora', peso: 400, italico: false });
  expect(f.arquivo).toMatch(/^fontes\/.+\.woff2$/);
  expect(await readFile(join(pasta, f.arquivo))).toEqual(await readFile(lora));
  expect(await disco.projeto.importarFonte(pasta, { nome: 'x.ttf', dados: new Uint8Array(PNG) })).toMatchObject({ ok: false, mensagem: expect.stringContaining('x.ttf') });
});

it('o modelo de página leva a imagem e a fonte para outro projeto, sem trocar arquivo de mesmo nome', async () => {
  const { disco, novo } = await iniciar(), a = await novo('A'), b = await novo('B');
  await mkdir(join(a, 'imagens')); await writeFile(join(a, 'imagens/foto.png'), PNG);
  await mkdir(join(b, 'imagens')); await writeFile(join(b, 'imagens/foto.png'), 'outra');
  const modelo: ModeloDePagina = {
    formato: 'rdarter/modelo-de-pagina', versao: 1, nome: 'capa', rotulo: 'Capa', papel: { tamanho: 'A4', orientacao: 'retrato' },
    secao: { id: 's', modo: 'fluxo', blocos: [{ tipo: 'imagem', id: 'i', arquivo: 'imagens/foto.png' }, { tipo: 'texto', id: 't', html: '<p onclick="x()">oi</p>' }] },
  };
  valor(await disco.modelo.salvar(a, modelo));
  const [lido] = valor(await disco.modelo.listar());
  expect(lido).toMatchObject({ nome: 'capa', rotulo: 'Capa' });
  const usado = valor(await disco.modelo.usar(b, 'capa')), [imagem, texto] = usado.secao.blocos;
  expect(imagem).toMatchObject({ arquivo: 'imagens/foto-2.png' });
  expect(texto).toMatchObject({ html: '<p>oi</p>' });
  expect(usado.arquivos).toBeUndefined();
  expect(await readFile(join(b, 'imagens/foto-2.png'))).toEqual(PNG);
  expect(await readFile(join(b, 'imagens/foto.png'), 'utf8')).toBe('outra');
  valor(await disco.modelo.usar(b, 'capa'));
  expect(await readdir(join(b, 'imagens'))).toHaveLength(2);
  valor(await disco.modelo.excluir('capa'));
  expect(valor(await disco.modelo.listar())).toEqual([]);
  expect((await disco.modelo.usar(b, '../capa')).ok).toBe(false);
});
it('modelo sem a imagem no disco não é salvo pela metade', async () => {
  const { disco, novo } = await iniciar(), pasta = await novo();
  const r = await disco.modelo.salvar(pasta, { formato: 'rdarter/modelo-de-pagina', versao: 1, nome: 'x', rotulo: 'X', papel: { tamanho: 'A4', orientacao: 'retrato' }, secao: { id: 's', modo: 'fluxo', blocos: [{ tipo: 'imagem', id: 'i', arquivo: 'imagens/sumiu.png' }] } });
  expect(r).toMatchObject({ ok: false, mensagem: expect.stringContaining('imagens/sumiu.png') });
  expect(valor(await disco.modelo.listar())).toEqual([]);
});

it('só grava em pasta sugerida ou escolhida, e avisa antes de trocar um arquivo', async () => {
  const { disco, dados, escolhas, novo } = await iniciar(), pasta = await novo('Aula 1'), fora = join(dados, 'fora');
  await mkdir(fora);
  const s = await disco.sugerirDestino(pasta, { ...projeto(), titulo: 'Aula 1' });
  expect(s.nome).toBe('Aula 1');
  expect(await disco.resolverDestino(pasta, { pasta: s.pasta, nome: 'Aula 1.pdf', tipo: 'pdf' })).toBe(join(s.pasta, 'Aula 1'));
  await expect(disco.resolverDestino(pasta, { pasta: fora, nome: 'a', tipo: 'pdf' })).rejects.toThrow('Escolha a pasta');
  escolhas.salvar = [fora];
  expect(await disco.escolherPasta(s.pasta)).toMatchObject({ pasta: fora });
  expect(await disco.resolverDestino(pasta, { pasta: fora, nome: '../../a', tipo: 'docx' })).toBe(join(fora, 'a').replace(/a$/, 'a'));
  await writeFile(join(fora, 'a.docx'), 'meu');
  await expect(disco.resolverDestino(pasta, { pasta: fora, nome: 'a', tipo: 'docx' })).rejects.toMatchObject({ codigo: 'existe' });
  expect(await disco.resolverDestino(pasta, { pasta: fora, nome: 'a', tipo: 'docx', substituir: true })).toBe(join(fora, 'a'));
  await writeFile(join(fora, 'folha-2.png'), 'x');
  await expect(disco.resolverDestino(pasta, { pasta: fora, nome: 'folha', tipo: 'png' })).rejects.toMatchObject({ codigo: 'existe' });
  // A próxima geração já abre na pasta escolhida.
  expect((await disco.sugerirDestino(pasta, projeto())).pasta).toBe(fora);
});
it('o .qmd leva a fonte importada e a regra dela', async () => {
  const { disco, escolhas, novo, dados } = await iniciar(), pasta = await novo();
  escolhas.fonte = [lora];
  const f = valor(await disco.projeto.importarFonte(pasta))!, arquivo = await disco.exportarQmd(pasta, { ...projeto(), fontes: [f] }, dados, 'Saída');
  expect(await readFile(join(arquivo, '..', f.arquivo))).toEqual(await readFile(lora));
});
