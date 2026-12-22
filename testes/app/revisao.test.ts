import { chmod, cp, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { expect, it } from 'vitest';
import { gravar } from '../../app/disco';
import { criarDisco } from '../../app/projetos';
import { tipoImagem } from '../../app/protocolo';
import type { Resposta } from '../../nucleo/contrato';
import { projeto } from '../nucleo/base';

const valor = <T,>(r: Resposta<T>) => { if (!r.ok) throw Error(r.mensagem + ' ' + r.detalhes); return r.valor; };
const com = (titulo: string) => ({ ...projeto(), titulo });
async function novo() {
  const dados = await realpath(await mkdtemp(join(tmpdir(), 'rdarter-'))), lixo: string[] = [], escolhas: string[] = [];
  const disco = await criarDisco({ dados: join(dados, 'app'), documentos: dados, lixeira: async c => { lixo.push(c); }, abrirPasta: async () => {}, escolher: async () => escolhas.splice(0, 1), limpar: async t => t, separar: async html => ({ html, titulo: null, css: '' }) });
  const criar = async (titulo: string) => valor(await disco.projeto.criar(com(titulo))).pasta;
  /** Como app/gerar-pdf.ts: escolhe o lugar, grava e registra. */
  const gerar = async (pasta: string, titulo: string, conteudo: string) => {
    await disco.exigir(pasta, true).catch(async () => { valor(await disco.projeto.abrir(pasta)); await disco.exigir(pasta, true); });
    const arquivo = await disco.destinoPdf(pasta, com(titulo));
    await writeFile(arquivo, conteudo);
    await disco.registrarPdf(pasta, arquivo, Buffer.from(conteudo));
    return arquivo;
  };
  return { ...disco, dados, lixo, escolhas, criar, gerar, raiz: join(dados, 'RDarter') };
}

it('excluir recusa a pasta que guarda outro projeto, a pasta dos projetos ou a dos elementos', async () => {
  const d = await novo(), a = await d.criar('A'), b = await d.criar('B'), livre = await d.criar('Livre');
  await mkdir(join(a, 'antigos/Tese'), { recursive: true });
  await writeFile(join(a, 'antigos/Tese/projeto.json'), '{}');
  expect(await d.projeto.excluir(a)).toMatchObject({ ok: false, mensagem: expect.stringContaining('antigos/Tese') });
  await mkdir(join(b, 'meus'));
  d.escolhas.push(join(b, 'meus'));
  expect(await d.configuracoes.escolherPasta('elementos')).toMatchObject({ ok: false });
  await writeFile(join(d.dados, 'app/configuracoes.json'), JSON.stringify({ ...d.obter(), pastas: { ...d.obter().pastas, elementos: join(b, 'meus') } }));
  const outro = await criarDisco({ dados: join(d.dados, 'app'), documentos: d.dados, lixeira: async c => { d.lixo.push(c); }, abrirPasta: async () => {}, escolher: async () => [], limpar: async t => t, separar: async html => ({ html, titulo: null, css: '' }) });
  expect(await outro.projeto.excluir(b)).toMatchObject({ ok: false, mensagem: expect.stringContaining('elementos') });
  expect(d.lixo).toEqual([]);
  valor(await d.projeto.excluir(livre));
  expect(d.lixo).toEqual([livre]);
});
it('a pasta de um projeto não vira pasta dos projetos nem dos elementos', async () => {
  const d = await novo(), a = await d.criar('A'), antes = structuredClone(d.obter());
  await mkdir(join(a, 'dentro'));
  for (const [qual, pasta] of [['projetos', a], ['elementos', a], ['projetos', join(a, 'dentro')]] as const) {
    d.escolhas.push(pasta);
    expect(await d.configuracoes.escolherPasta(qual)).toMatchObject({ ok: false, mensagem: expect.stringContaining('projeto') });
  }
  expect(d.obter()).toEqual(antes);
});

it('a cópia feita à mão não substitui o PDF do original', async () => {
  const d = await novo(), a = await d.criar('Relatório'), original = await d.gerar(a, 'Relatório', 'um'), copia = join(d.raiz, 'Relatório (copy)');
  await cp(a, copia, { recursive: true });
  const daCopia = await d.gerar(copia, 'Relatório', 'dois');
  expect(basename(daCopia)).toBe('Relatório 2.pdf');
  expect(await readFile(original, 'utf8')).toBe('um');
  // Cada um continua com o seu.
  expect(await d.gerar(copia, 'Relatório', 'três')).toBe(daCopia);
  expect(await d.gerar(a, 'Relatório', 'quatro')).toBe(original);
});
it('a pasta renomeada continua com o próprio PDF, mesmo que outro projeto ocupe o nome antigo', async () => {
  const d = await novo(), a = await d.criar('Relatório'), original = await d.gerar(a, 'Relatório', 'um'), nova = join(d.raiz, 'Entregue');
  await rename(a, nova);
  expect(await d.gerar(nova, 'Relatório', 'dois')).toBe(original);
  const outro = await d.criar('Relatório');
  expect(outro).toBe(a);
  expect(basename(await d.gerar(outro, 'Relatório', 'três'))).toBe('Relatório 2.pdf');
  expect(await d.gerar(nova, 'Relatório', 'quatro')).toBe(original);
});
it('PDF trocado por fora, ou de um projeto que veio de outro computador, não é substituído', async () => {
  const d = await novo(), a = await d.criar('Relatório'), original = await d.gerar(a, 'Relatório', 'um');
  await writeFile(original, 'com anotações');
  expect(basename(await d.gerar(a, 'Relatório', 'dois'))).toBe('Relatório 2.pdf');
  expect(basename(await d.gerar(a, 'Relatório', 'três'))).toBe('Relatório 2.pdf');
  expect(await readFile(original, 'utf8')).toBe('com anotações');
  const recebido = join(d.raiz, 'Recebido');
  await cp(a, recebido, { recursive: true });
  await writeFile(join(recebido, '.rdarter/pdf.json'), JSON.stringify({ versao: 1, pasta: '/outro/computador', arquivos: { 'Relatório.pdf': '00' } }));
  expect(basename(await d.gerar(recebido, 'Relatório', 'x'))).toBe('Relatório 3.pdf');
});
it('fora da pasta dos projetos, o PDF fica dentro da pasta e a cópia usa o dela', async () => {
  const d = await novo(), fora = join(d.dados, 'fora'), copia = join(d.dados, 'copia');
  await mkdir(fora); await writeFile(join(fora, 'projeto.json'), JSON.stringify(com('X')));
  expect(await d.gerar(fora, 'X', 'um')).toBe(join(fora, 'X.pdf'));
  await cp(fora, copia, { recursive: true });
  expect(await d.gerar(copia, 'X', 'dois')).toBe(join(copia, 'X.pdf'));
  expect(await readFile(join(fora, 'X.pdf'), 'utf8')).toBe('um');
});

it('duplicar leva os arquivos do projeto e deixa o que é só do original', async () => {
  const d = await novo(), a = await d.criar('Vendas');
  await d.gerar(a, 'Vendas', 'pdf');
  await mkdir(join(a, 'dados/2026'), { recursive: true }); await mkdir(join(a, '.rdarter/historico'), { recursive: true }); await mkdir(join(a, 'outro'));
  for (const [f, t] of [['dados.csv', 'x\n1'], ['logo.png', 'x'], ['dados/2026/a.csv', 'a'], ['.rdarter/figuras/a-1.png', 'g'], ['.rdarter/historico/1.json', 'h'], ['outro/projeto.json', '{}'], ['1f0e7c1a-1111-4222-8333-444455556666.tmp', 't']] as const) await writeFile(join(a, f), t);
  await symlink('/etc', join(a, 'atalho'));
  const { pasta } = valor(await d.projeto.duplicar(a));
  expect((await readdir(pasta, { recursive: true })).sort()).toEqual(['.rdarter', '.rdarter/figuras', '.rdarter/figuras/a-1.png', 'dados', 'dados.csv', 'dados/2026', 'dados/2026/a.csv', 'logo.png', 'projeto.json']);
  expect(JSON.parse(await readFile(join(pasta, 'projeto.json'), 'utf8')).titulo).toBe('Vendas (cópia)');
});
it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('duplicar diz qual arquivo não pôde ser lido e não deixa cópia', async () => {
  const d = await novo(), a = await d.criar('A');
  await mkdir(join(a, 'dados'));
  await writeFile(join(a, 'dados/x.csv'), '1');
  await chmod(join(a, 'dados/x.csv'), 0);
  expect(await d.projeto.duplicar(a)).toMatchObject({ ok: false, mensagem: expect.stringContaining('“dados/x.csv”') });
  await chmod(join(a, 'dados/x.csv'), 0o600); await chmod(join(a, 'dados'), 0);
  expect(await d.projeto.duplicar(a)).toMatchObject({ ok: false, mensagem: expect.stringContaining('“dados”') });
  await chmod(join(a, 'dados'), 0o700);
  await mkdir(join(a, '.rdarter/figuras'), { recursive: true }); await writeFile(join(a, '.rdarter/figuras/g.png'), 'x'); await chmod(join(a, '.rdarter/figuras/g.png'), 0);
  expect(await d.projeto.duplicar(a)).toMatchObject({ ok: false, mensagem: expect.stringContaining('“.rdarter/figuras/g.png”') });
  expect((await readdir(d.raiz)).sort()).toEqual(['A', 'elementos']);
});
it('uma cópia grande não segura as gravações, e fechar o app a interrompe sem deixar restos', async () => {
  const d = await novo(), aberto = valor(await d.projeto.criar(com('Grande')));
  await mkdir(join(aberto.pasta, 'dados'));
  await Promise.all(Array.from({ length: 3000 }, (_, i) => writeFile(join(aberto.pasta, 'dados', i + '.csv'), 'x')));
  let pronta = false;
  const copia = d.projeto.duplicar(aberto.pasta).finally(() => { pronta = true; });
  valor(await d.projeto.salvar(aberto.pasta, com('Grande'), aberto.marca));
  expect(pronta).toBe(false);
  await d.terminar();
  expect(await copia).toMatchObject({ ok: false, codigo: 'cancelado' });
  expect((await readdir(d.raiz)).filter(n => n.startsWith('Grande'))).toEqual(['Grande']);
});

it('SVG com comentário, DOCTYPE e cabeçalho longo é aceito; outro XML não', () => {
  const tipo = (t: string) => tipoImagem(new TextEncoder().encode(t)), xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  for (const t of ['<svg xmlns="x">', '\ufeff' + xml + '<!-- Generator: Adobe > Illustrator -->\n<svg>', xml + '<!DOCTYPE svg PUBLIC "a"\n "b">\n<!-- graphviz -->\n<svg width="1">',
    xml + '<!DOCTYPE svg [ <!ENTITY ns "http://x/">\n<!ENTITY b "c"> ]>\n<svg>', '<!--' + 'x'.repeat(5000) + '-->' + xml + '<svg>']) expect(tipo(t)).toBe('svg+xml');
  for (const t of ['<html><svg>', '<!-- <svg> -->', '<!-- sem fim <svg>', '<!DOCTYPE html><html>', 'texto <svg>', '<!DOCTYPE svg [ <svg>', '<svgx>']) expect(() => tipo(t)).toThrow();
});
it('projeto com título iniciado por ponto aparece na lista', async () => {
  const d = await novo(), pasta = await d.criar('.NET e R');
  expect(basename(pasta)).toBe('NET e R');
  for (const [t, nome] of [['...', 'Documento'], [' . oculto', 'oculto'], ['.con', '_con']] as const) expect(basename(await d.criar(t))).toBe(nome);
});
it('duas imagens de mesmo nome importadas juntas viram dois arquivos', async () => {
  const d = await novo(), a = await d.criar('A'), png = (n: number) => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n]);
  const r = await Promise.all([1, 2].map(n => d.projeto.importarImagem(a, { nome: 'image.png', dados: png(n) })));
  expect(r.map(x => valor(x)!.arquivo).sort()).toEqual(['imagens/image-2.png', 'imagens/image.png']);
  expect(await readdir(join(a, 'imagens'))).toHaveLength(2);
});

it('no Windows, gravar tenta de novo enquanto outro programa segura o arquivo', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'rdarter-')), arquivo = join(pasta, 'a.json');
  await writeFile(arquivo, 'antes');
  const trocar = (codigo: string, vezes: number) => { let n = 0; return Object.assign(async (de: string, para: string) => { if (n++ < vezes) throw Object.assign(Error(codigo), { code: codigo }); await rename(de, para); }, { vezes: () => n }); };
  for (const codigo of ['EPERM', 'EBUSY', 'EACCES']) {
    const t = trocar(codigo, 3);
    await gravar(arquivo, codigo, undefined, { trocar: t, windows: true });
    expect([await readFile(arquivo, 'utf8'), t.vezes()]).toEqual([codigo, 4]);
  }
  const preso = trocar('EBUSY', Infinity), inicio = Date.now();
  await expect(gravar(arquivo, 'x', undefined, { trocar: preso, windows: true })).rejects.toThrow('EBUSY');
  expect(Date.now() - inicio).toBeGreaterThan(800);
  expect(Date.now() - inicio).toBeLessThan(2000);
  // Erro de outro tipo, outro sistema e cancelamento não esperam.
  for (const [codigo, windows] of [['ENOSPC', true], ['EBUSY', false]] as const) {
    const t = trocar(codigo, Infinity);
    await expect(gravar(arquivo, 'x', undefined, { trocar: t, windows })).rejects.toThrow(codigo);
    expect(t.vezes()).toBe(1);
  }
  const parar = new AbortController();
  setTimeout(() => parar.abort(Error('parou')), 60);
  await expect(gravar(arquivo, 'x', parar.signal, { trocar: trocar('EBUSY', Infinity), windows: true })).rejects.toThrow('parou');
  expect([await readFile(arquivo, 'utf8'), await readdir(pasta)]).toEqual(['EACCES', ['a.json']]);
  await rm(pasta, { recursive: true });
});
