import { expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, rm, truncate, writeFile, readFile, readdir, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarDisco } from '../../app/projetos';
import { lerDocumento } from '../../app/importar';
import { todosOsBlocos } from '../../nucleo/blocos';
import { projetoParaQmd } from '../../nucleo/json-para-qmd';
import { pandoc } from '../r/base';

async function iniciar(nome = 'ação.R') {
  const dados = await mkdtemp(join(tmpdir(), 'rdarter-importar-'));
  const origem = join(dados, 'origem');
  await mkdir(origem);
  const arquivo = join(origem, nome);
  const escolher = vi.fn(async () => [arquivo]);
  const criar = () =>
    criarDisco({
      dados,
      documentos: dados,
      escolher,
      lixeira: async () => {},
      abrirPasta: async () => {},
      limpar: async (x) => x,
      separar: async (html) => ({ html, titulo: null, css: '' }),
    });
  const disco = await criar();
  return { criar, escolher, arquivo, dados, origem, p: disco.projeto, raiz: disco.obter().pastas.projetos };
}
it('só aceita a escolha atual, cancelar não cria projeto e abrir sem rodar persiste', async () => {
  const { criar, escolher, arquivo, p, raiz } = await iniciar();
  const original = Buffer.from('# café\r\nx=1', 'latin1');
  await writeFile(arquivo, original);
  const antes = await readdir(raiz);
  expect(await p.abrirArquivo(arquivo, 'confiar')).toMatchObject({ ok: false });
  expect(await p.escolherArquivo()).toMatchObject({ valor: { situacao: 'precisa-confirmar' } });
  expect(await p.abrirArquivo(arquivo + '2.R', 'confiar')).toMatchObject({ ok: false });
  escolher.mockResolvedValueOnce([]);
  expect(await p.escolherArquivo()).toMatchObject({ codigo: 'cancelado' });
  expect(await readdir(raiz)).toEqual(antes);
  await p.escolherArquivo();
  const r = await p.abrirArquivo(arquivo, 'sem-rodar');
  if (!r.ok || r.valor.situacao !== 'aberto') throw Error(JSON.stringify(r));
  const { pasta, semRodar, projeto } = r.valor.aberto;
  expect(semRodar).toBe(true);
  expect(todosOsBlocos(projeto)).toMatchObject([{ r: '# café\nx=1' }]);
  expect(await readFile(arquivo)).toEqual(original);
  expect(await p.abrirArquivo(arquivo, 'confiar')).toMatchObject({ ok: false });
  const disco = await criar();
  expect(await disco.projeto.abrir(pasta)).toMatchObject({ valor: { situacao: 'precisa-confirmar' } });
  expect(await disco.projeto.duplicar(pasta)).toMatchObject({ codigo: 'nao-confiavel' });
  await expect(disco.exigir(pasta, true)).rejects.toThrow();
  expect(await disco.projeto.abrirArquivo(join(pasta, 'projeto.json'), 'confiar')).toMatchObject({
    valor: { aberto: { semRodar: false } },
  });
  expect(await (await criar()).projeto.abrir(pasta)).toMatchObject({
    valor: { aberto: { semRodar: false } },
  });
});
it('recusa mais de 5 MB antes de chamar Pandoc', async () => {
  const { p, arquivo } = await iniciar('grande.qmd');
  await writeFile(arquivo, Buffer.alloc(5 * 1024 * 1024 + 1));
  expect(await p.escolherArquivo()).toMatchObject({ ok: false, mensagem: expect.stringContaining('5 MB') });
});
it.skipIf(!pandoc)('copia só dados e imagens locais válidos e preserva o original', async () => {
  const { p, arquivo, origem, dados } = await iniciar('teste.Rmd');
  await mkdir(join(origem, 'dados'));
  await writeFile(join(origem, 'dados', 'x.csv'), 'ação');
  await writeFile(join(dados, 'fora.csv'), 'fora');
  await symlink(join(dados, 'fora.csv'), join(origem, 'atalho.csv'));
  await writeFile(join(origem, 'mapa.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
  await writeFile(join(origem, 'falsa.png'), 'não');
  const fonte = [
    '\ufeff---',
    'title: Ação',
    'subtitle: Estudo',
    'author: José',
    'date: 2026',
    '---',
    '',
    '# Ação',
    '',
    '![Mapa](mapa.png){width=40% fig-alt="Rua"}',
    '',
    '![](falsa.png)',
    '',
    '![](https://example.org/img.png)',
    '',
    '<script>alert(1)</script>',
    '',
    '```{r nome, echo=FALSE}',
    'read.csv("dados/x.csv")',
    'read.csv("atalho.csv")',
    'read.csv("../fora.csv")',
    'read.csv(".oculto.csv")',
    'read.csv("projeto.json")',
    '```',
  ].join('\r\n');
  await writeFile(arquivo, fonte);
  expect(await p.escolherArquivo()).toMatchObject({
    valor: { situacao: 'precisa-confirmar', titulo: 'Ação' },
  });
  const r = await p.abrirArquivo(arquivo, 'confiar');
  if (!r.ok || r.valor.situacao !== 'aberto') throw Error(JSON.stringify(r));
  const { pasta, avisos, projeto } = r.valor.aberto;
  expect(await readFile(join(pasta, 'dados', 'x.csv'), 'utf8')).toBe('ação');
  expect(await readdir(pasta)).toEqual(expect.arrayContaining(['mapa.png', 'projeto.json']));
  expect(await readFile(arquivo, 'utf8')).toBe(fonte);
  for (const s of ['atalho.csv', '../fora.csv', 'falsa.png', 'https://', '.oculto.csv', 'projeto.json'])
    expect(avisos.join()).toContain(s);
  expect(JSON.stringify(projeto)).not.toContain('<script>');
  expect(todosOsBlocos(projeto).slice(0, 5)).toMatchObject([
    { html: '<p>Ação</p>' },
    { html: '<p>Estudo</p>' },
    { html: '<p>José</p>' },
    { html: '<p>2026</p>' },
    { arquivo: 'mapa.png', legenda: 'Mapa', descricao: 'Rua', larguraPorcento: 40 },
  ]);
});
it.skipIf(!pandoc)('lê só YAML, vazio, quebras e a ida e volta de um qmd', async () => {
  const { arquivo } = await iniciar('exemplo.qmd');
  async function ler(s: string) {
    await writeFile(arquivo, s);
    return (await lerDocumento(arquivo)).projeto;
  }
  expect((await ler('')).titulo).toBe('exemplo');
  expect((await ler('---\ntitle: Só título\n---\n')).titulo).toBe('Só título');
  expect((await ler('\\newpage\n\n\\pagebreak\n\n{{< pagebreak >}}')).secoes).toHaveLength(4);
  const projeto = await ler(
    '---\ntitle: Ação\n---\n\nUm **texto**.\n\n| A | B |\n|---|--:|\n| ó | 2 |\n\n```{r}\n#| output: false\nx <- 2\n```',
  );
  const esperado = [
    { html: '<p>Ação</p>' },
    { html: '<p>Um <strong>texto</strong>.</p>' },
    {
      linhas: [
        ['A', 'B'],
        ['ó', '2'],
      ],
      alinhamentos: ['left', 'right'],
    },
    { r: 'x <- 2', mostrarResultado: false },
  ];
  expect(todosOsBlocos(projeto)).toMatchObject(esperado);
  expect(todosOsBlocos(await ler(projetoParaQmd(projeto, {})))).toMatchObject(esperado);
});

it('sem Pandoc, explica a falta e ainda abre R', async () => {
  const { arquivo } = await iniciar('arquivo.qmd');
  await writeFile(arquivo, 'texto');
  vi.stubEnv('RDARTER_PANDOC', arquivo + '.ausente');
  try {
    await expect(lerDocumento(arquivo)).rejects.toThrow('Pandoc');
    await writeFile(arquivo + '.R', 'x <- 2');
    expect(todosOsBlocos((await lerDocumento(arquivo + '.R')).projeto)).toMatchObject([{ r: 'x <- 2' }]);
  } finally {
    vi.unstubAllEnvs();
  }
});
it('não copia dados acima do limite, caminhos absolutos ou ocultos', async () => {
  const { arquivo, origem, p } = await iniciar();
  const absoluto = join(origem, 'dados.csv');
  for (const nome of ['.dados.csv', 'grande.csv', 'dados.csv']) await writeFile(join(origem, nome), 'x');
  await truncate(join(origem, 'grande.csv'), 201 * 1024 * 1024);
  await writeFile(
    arquivo,
    ['.dados.csv', 'grande.csv', absoluto].map((x) => 'read.csv(' + JSON.stringify(x) + ')').join('\n'),
  );
  await p.escolherArquivo();
  const r = await p.abrirArquivo(arquivo, 'confiar');
  if (!r.ok || r.valor.situacao !== 'aberto') throw Error(JSON.stringify(r));
  expect(r.valor.aberto.avisos).toHaveLength(3);
  expect(await readdir(r.valor.aberto.pasta)).toEqual(['projeto.json']);
});
it('remove a pasta reservada se falhar ao gravar o projeto depois dos dados', async () => {
  const { arquivo, origem, p, raiz } = await iniciar();
  await writeFile(arquivo, 'read.csv("x.csv")');
  await writeFile(join(origem, 'x.csv'), '1');
  const antes = await readdir(raiz);
  await p.escolherArquivo();
  const disco = await import('../../app/disco');
  const gravar = disco.gravar;
  const falha = vi.spyOn(disco, 'gravar').mockImplementation(async (nome, ...args) => {
    if (nome.endsWith('projeto.json')) throw Error('disco cheio');
    await gravar(nome, ...args);
  });
  try {
    expect(await p.abrirArquivo(arquivo, 'confiar')).toMatchObject({ ok: false });
    expect(await readdir(raiz)).toEqual(antes);
  } finally {
    falha.mockRestore();
  }
});

it.skipIf(!pandoc)('não perde código dentro de lista, tira comentários e respeita as aspas', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'rdarter-perdas-')), arquivo = join(pasta, 'a.Rmd');
  try {
    await writeFile(arquivo, "<!-- lembrete -->\n\nDe 'um' e \"dois\". <!-- outro -->\n\n1. Passo:\n\n    ```\n    linha 1\n    linha 2\n    ```\n\n2. Fim\n");
    const blocos = (await lerDocumento(arquivo)).projeto.secoes[0]!.blocos;
    expect(blocos).toHaveLength(2);
    expect(blocos[1]).toMatchObject({ html: expect.stringMatching(/^<p>De ‘um’ e “dois”\.\s*<\/p><ol><li><p>Passo:<\/p><p>linha 1<br>linha 2<\/p><\/li><li>.*Fim/) });
  } finally { await rm(pasta, { recursive: true, force: true }); }
});
