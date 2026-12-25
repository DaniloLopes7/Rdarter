import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarVerificador } from '../../app/ambiente';
import { criarDisco, pastaCurta } from '../../app/projetos';
import { prepararProjeto } from '../../app/limpeza';
import { enderecoDeArquivo, MARCA_DE_PESADO, type Resposta } from '../../nucleo/contrato';
import type { Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { codigo, projeto } from '../nucleo/base';

const valor = <T,>(r: Resposta<T>) => { if (!r.ok) throw Error(r.mensagem); return r.valor; };
async function iniciar(base?: string, pastas: string[] = [], imagensDoApp?: string) {
  const dados = base ?? await mkdtemp(join(tmpdir(), 'rdarter-'));
  const disco = await criarDisco({ dados, documentos: dados, imagensDoApp, lixeira: async () => {}, abrirPasta: async () => {}, escolher: async () => pastas.splice(0, 1), limpar: async t => t.map(x => x.replace(/ onclick="[^"]*"/, '')), separar: async html => ({ html, titulo: null, css: '' }) });
  return { ...disco, dados };
}
const com = (r: string): Projeto => projeto({ tipo: 'codigo', id: 'a', r }, { tipo: 'codigo', id: 'b', r: 'x' });
const certo = (pasta: string): ResultadoDeBloco => ({ status: 'ok', saida: ['1'], avisos: [], erros: [], graficos: [enderecoDeArquivo(pasta, '.rdarter/figuras/a-1.png') + '?v=1'] });

it('pasta escolhida que sumiu: abre, avisa, não recria e não apaga a escolha', async () => {
  const dados = await mkdtemp(join(tmpdir(), 'rdarter-')), sumida = join(dados, 'pendrive'), outra = join(dados, 'outra');
  await mkdir(join(dados, 'app')); await mkdir(outra);
  const base = (await iniciar(join(dados, 'app'))).obter();
  await writeFile(join(dados, 'app/configuracoes.json'), JSON.stringify({ ...base, pastas: { projetos: sumida, elementos: join(sumida, 'elementos') } }));
  const d = await iniciar(join(dados, 'app'), [outra]);
  expect(await d.projeto.listar()).toMatchObject({ ok: false, mensagem: expect.stringContaining(sumida) });
  expect(await d.projeto.criar(projeto())).toMatchObject({ ok: false });
  expect(await d.elemento.listar()).toMatchObject({ ok: false, mensagem: expect.stringContaining('elementos') });
  expect(await readdir(dados)).not.toContain('pendrive');
  expect(JSON.parse(await readFile(join(dados, 'app/configuracoes.json'), 'utf8')).pastas.projetos).toBe(sumida);
  valor(await d.configuracoes.escolherPasta('projetos'));
  expect(valor(await d.projeto.listar())).toEqual([]);
});
it('configuração estragada não impede abrir e fica guardada', async () => {
  const { dados } = await iniciar();
  await writeFile(join(dados, 'configuracoes.json'), '{"versao":2');
  expect((await iniciar(dados)).obter().execucao.tempoLimitePadrao).toBe(10);
  expect(await readFile(join(dados, 'configuracoes.anterior.json'), 'utf8')).toBe('{"versao":2');
});
it('o tema é opcional, fica gravado e só aceita os três valores', async () => {
  const d = await iniciar();
  expect(await d.configuracoes.ler()).not.toHaveProperty('tema');
  expect(valor(await d.configuracoes.salvar({ ...await d.configuracoes.ler(), tema: 'escuro' })).tema).toBe('escuro');
  expect((await d.configuracoes.salvar({ ...await d.configuracoes.ler(), tema: 'roxo' as never })).ok).toBe(false);
});
it('mudanças juntas na configuração não se perdem', async () => {
  const d = await iniciar();
  await Promise.all([d.definirR('/r/Rscript'), d.projeto.criar(projeto()), d.projeto.criar(projeto())]);
  expect(d.obter()).toMatchObject({ r: { caminho: '/r/Rscript' }, recentes: [expect.any(String), expect.any(String)] });
});
it('fechar logo depois de mudar a configuração espera a gravação', async () => {
  const d = await iniciar(), c = d.obter();
  void d.configuracoes.salvar({ ...c, execucao: { ...c.execucao, esperaSegundos: 5 } });
  void d.configuracoes.salvar({ ...c, execucao: { ...c.execucao, esperaSegundos: 3, tempoLimitePadrao: 60 } });
  await d.terminar();
  // Leitura direta: o app encerra neste ponto, sem dar mais tempo ao disco.
  expect(JSON.parse(readFileSync(join(d.dados, 'configuracoes.json'), 'utf8')).execucao).toMatchObject({ esperaSegundos: 3, tempoLimitePadrao: 60 });
});
it('recusa elemento com CSS inválido e mantém o anterior', async () => {
  const { elemento, obter } = await iniciar(), e = valor(await elemento.listar()).find(x => x.tipo === 'html')!;
  if (e.tipo !== 'html') throw Error();
  for (const css of ['.a { color: red', '.a { color: red }}'])
    expect(await elemento.salvar({ ...e, css })).toMatchObject({ ok: false, mensagem: expect.stringContaining('chave') });
  expect(JSON.parse(await readFile(join(obter().pastas.elementos, e.nome + '.json'), 'utf8')).css).toBe(e.css);
  const r = valor(await elemento.importar([{ nome: 'x.html', dados: Buffer.from('<p>a</p>') }, { nome: 'x.css', dados: Buffer.from('p {') }]));
  expect(r).toMatchObject({ importados: [], falhas: [{ arquivo: 'x.html' }] });
});
it('o último teste só volta para o código que ele rodou, inclusive na cópia do projeto', async () => {
  const d = await iniciar(), { pasta, marca } = valor(await d.projeto.criar(com('1')));
  await d.guardarResultados(pasta, com('1'), { a: certo(pasta), b: certo(pasta) });
  expect(Object.keys(await d.lerResultados(pasta, com('1')))).toEqual(['a', 'b']);
  const copia = valor(await d.projeto.duplicar(pasta));
  expect(copia).toMatchObject({ testado: true, erros: 0, titulo: com('1').titulo + ' (cópia)' });
  expect(copia.resultados.a!.graficos[0]).toContain(enderecoDeArquivo(copia.pasta, '.rdarter/figuras/a-1.png'));
  // O bloco b não mudou, mas depende do a.
  valor(await d.projeto.salvar(pasta, com('2'), marca));
  expect(valor(await d.projeto.listar()).find(p => p.pasta === pasta)).toMatchObject({ testado: false, resultados: {} });
});
it('ao abrir, marca o desenho em SVG que tem uma foto dentro, e a marca não vai para o arquivo', async () => {
  const d = await iniciar(), { pasta } = valor(await d.projeto.criar(com('1'))), figuras = join(pasta, '.rdarter/figuras');
  const desenho = (nome: string) => ({ ...certo(pasta), graficos: [enderecoDeArquivo(pasta, '.rdarter/figuras/' + nome) + '?v=1'] });
  await d.guardarResultados(pasta, com('1'), { a: desenho('a-1.svg'), b: desenho('b-1.svg') });
  await writeFile(join(figuras, 'a-1.svg'), '<svg><defs><image href="data:image/png;base64,AA=="/></defs></svg>');
  await writeFile(join(figuras, 'b-1.svg'), '<svg><path d="M0 0"/></svg>');
  const abrir = async () => { const r = valor(await d.projeto.abrir(pasta)); if (r.situacao !== 'aberto') throw Error(r.situacao); return r.aberto.resultados; };
  const r = await abrir();
  expect([r.a!.graficos[0]!.endsWith(MARCA_DE_PESADO), r.b!.graficos[0]!.endsWith(MARCA_DE_PESADO)]).toEqual([true, false]);
  await d.guardarResultados(pasta, com('1'), r);
  expect(await readFile(join(pasta, '.rdarter/resultados.json'), 'utf8')).toContain('"a-1.svg"');
});
it('PDF de outro projeto com o mesmo título nunca é substituído', async () => {
  const d = await iniciar(), a = valor(await d.projeto.criar(projeto())), b = valor(await d.projeto.criar(projeto()));
  await d.exigir(a.pasta, true); await d.exigir(b.pasta, true);
  const primeiro = await d.destinoPdf(a.pasta, projeto());
  await writeFile(primeiro, 'a');
  await d.registrarPdf(a.pasta, primeiro, Buffer.from('a'));
  const segundo = await d.destinoPdf(b.pasta, projeto());
  expect(segundo).not.toBe(primeiro);
  expect(await d.destinoPdf(a.pasta, projeto())).toBe(primeiro);
});
it('arquivo que não é projeto, versão nova e nome diferente têm mensagem própria', async () => {
  const { dados, projeto: p } = await iniciar(), pasta = join(dados, 'x'), arquivo = join(pasta, 'projeto.json');
  await mkdir(pasta);
  for (const [conteudo, mensagem] of [['{"a":1}', 'não é um projeto'], ['[]', 'não é um projeto'], [JSON.stringify({ ...projeto(), versao: 3 }), 'versão mais nova']] as const) {
    await writeFile(arquivo, conteudo);
    expect(await p.abrirArquivo(arquivo, 'confiar')).toMatchObject({ ok: false, codigo: 'nao-e-projeto', mensagem: expect.stringContaining(mensagem) });
    expect(await readFile(arquivo, 'utf8')).toBe(conteudo);
  }
  await writeFile(join(pasta, 'baixado (1).json'), JSON.stringify(projeto()));
  expect(await p.abrirArquivo(join(pasta, 'baixado (1).json'), 'perguntar')).toMatchObject({ ok: false, mensagem: expect.stringContaining('projeto.json') });
});
it('projeto sem código R abre sem pergunta, mas o código que aparecer depois pede confirmação', async () => {
  const d = await iniciar(), pasta = join(d.dados, 'x'), arquivo = join(pasta, 'projeto.json');
  await mkdir(pasta);
  await writeFile(arquivo, JSON.stringify(projeto()));
  expect(valor(await d.projeto.abrir(pasta))).toMatchObject({ situacao: 'aberto', aberto: { semRodar: false } });
  await writeFile(arquivo, JSON.stringify(projeto(codigo('a'))));
  expect(valor(await d.projeto.abrir(pasta))).toMatchObject({ situacao: 'precisa-confirmar' });
  await expect(d.exigir(pasta, true)).rejects.toThrow();
});
it('todo caminho até o .qmd limpa texto e elemento, e preenche a cópia', async () => {
  const p = projeto({ tipo: 'texto', id: 't', html: '<p onclick="x()">a</p>' }, { tipo: 'elemento', id: 'e', modelo: 'm', campos: {} });
  const limpo = await prepararProjeto(p, async () => [{ formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'm', rotulo: 'M', html: '<b onclick="y()">b</b>', css: '', campos: [], exemplo: {} }], async t => t.map(x => x.replace(/ onclick="[^"]*"/, '')));
  expect(limpo.secoes[0]!.blocos).toMatchObject([{ html: '<p>a</p>' }, { copia: { html: '<b>b</b>' } }]);
  expect(JSON.stringify(p)).toContain('onclick');
  await expect(prepararProjeto(p, async () => [], async t => t)).rejects.toMatchObject({ bloco: 'e' });
});
it('mostra a pasta como a pessoa a conhece', () => {
  expect(pastaCurta('/home/ana/Documentos/RDarter', '/home/ana')).toBe('Documentos/RDarter');
  expect(pastaCurta('/media/pen', '/home/ana')).toBe('/media/pen');
});
it('na abertura vale o último diagnóstico, até um dos arquivos mudar', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'rdarter-')), guardado = join(pasta, 'ambiente.json'), r = join(pasta, 'Rscript');
  const { vi } = await import('vitest');
  await writeFile(r, '#!/bin/sh\necho 4.5.2\n', { mode: 0o755 });
  vi.stubEnv('RDARTER_R', r); vi.stubEnv('RDARTER_PANDOC', r);
  try {
    const { size, mtimeMs } = await stat(r), ambiente = { completo: true, r: { caminho: r, versao: '4.5.2' }, pandoc: { caminho: r, versao: '3' }, pacotes: [], sessaoOk: true, versaoDoApp: '0' };
    await writeFile(guardado, JSON.stringify({ ambiente, arquivos: [r], marca: JSON.stringify([[r, size, mtimeMs]]) }));
    const verificador = criarVerificador(guardado);
    expect(await verificador(null, '1')).toEqual({ ...ambiente, versaoDoApp: '1' });
    expect((await verificador(null, '1')).completo).toBe(false);
    await utimes(r, 1, 1);
    expect((await criarVerificador(guardado)(null, '1')).completo).toBe(false);
  } finally { vi.unstubAllEnvs(); }
});
it('aumentar o limite invalida só o tempo esgotado', async () => {
  const d = await iniciar(), { pasta } = valor(await d.projeto.criar(com('1')));
  await d.guardarResultados(pasta, com('1'), { a: certo(pasta), b: { ...certo(pasta), status: 'tempo' } });
  expect((await d.lerResultados(pasta, com('1'))).b?.status).toBe('tempo');
  const novo = com('1');
  for (const b of novo.secoes[0]!.blocos) if (b.tipo === 'codigo') b.tempoLimite = 30;
  expect(Object.keys(await d.lerResultados(pasta, novo))).toEqual(['a']);
});
it('sem limite próprio, vale o limite padrão das Configurações', async () => {
  const d = await iniciar(), { pasta } = valor(await d.projeto.criar(com('1')));
  const p = com('1');
  for (const b of p.secoes[0]!.blocos) if (b.tipo === 'codigo') delete b.tempoLimite;
  await d.guardarResultados(pasta, p, { a: certo(pasta), b: { ...certo(pasta), status: 'tempo' } });
  const c = d.obter();
  valor(await d.configuracoes.salvar({ ...c, execucao: { ...c.execucao, tempoLimitePadrao: 30 } }));
  expect(Object.keys(await d.lerResultados(pasta, p))).toEqual(['a']);
});

it('as imagens do app vão para a pasta de cada documento, sem passar por cima das que já estão lá', async () => {
  const origem = await mkdtemp(join(tmpdir(), 'rdarter-imagens-'));
  await writeFile(join(origem, 'aneis.jpg'), 'do app');
  const d = await iniciar(undefined, [], origem), foto = (id: string, nome: string) => ({ tipo: 'imagem' as const, id, arquivo: `imagens/app-${nome}.jpg` });
  const a = valor(await d.projeto.criar(projeto(foto('a', 'aneis')))), b = valor(await d.projeto.criar(projeto(foto('a', 'aneis'), foto('b', 'aneis'))));
  for (const { pasta, avisos } of [a, b]) { expect(await readFile(join(pasta, 'imagens/app-aneis.jpg'), 'utf8')).toBe('do app'); expect(avisos).toEqual([]); }
  await writeFile(join(a.pasta, 'imagens/app-aneis.jpg'), 'da pessoa');
  valor(await d.projeto.salvar(a.pasta, a.projeto, a.marca));
  expect(await readFile(join(a.pasta, 'imagens/app-aneis.jpg'), 'utf8')).toBe('da pessoa');
  const vazio = valor(await d.projeto.criar(projeto())), cheio = valor(await d.projeto.salvar(vazio.pasta, projeto(foto('a', 'aneis')), vazio.marca));
  expect(await readFile(join(cheio.pasta, 'imagens/app-aneis.jpg'), 'utf8')).toBe('do app');
});
it('sem a imagem no app, o documento nasce com um aviso', async () => {
  const d = await iniciar(), r = valor(await d.projeto.criar(projeto({ tipo: 'imagem', id: 'a', arquivo: 'imagens/app-sumiu.jpg' })));
  expect(r.avisos.join()).toContain('sumiu');
});
