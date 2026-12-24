import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { executar } from '../../app/processos';
import { montarItens } from '../../nucleo/item';
import { projetoParaQmd } from '../../nucleo/json-para-qmd';
import type { BlocoItem } from '../../nucleo/tipos';
import { abrirSessao, bloco, compilar, documento, novaPasta, r } from './base';

const item = (id: string, codigo: string, mais: Partial<BlocoItem> = {}): BlocoItem => ({ tipo: 'item', id, modelo: id, rotulo: 'Meu item', r: codigo, valores: {}, ...mais });
const doDisco = (pasta: string, endereco: string) => readFile(join(pasta, decodeURIComponent(new URL(endereco).pathname.split('/').slice(2).join('/'))), 'utf8');

describe.skipIf(!r)('itens em R', () => {
  let s: Awaited<ReturnType<typeof abrirSessao>>;
  beforeAll(async () => { s = await abrirSessao(); });
  afterAll(() => s.sessao.encerrar());
  const um = async (codigo: string, mais?: Partial<BlocoItem>) => (await s.testar(documento(item('b', codigo, mais)))).resultados['b']!;

  it('desenho em vetor, transparente e na medida do bloco', async () => {
    const x = await um('f <- function(cor = "#141414", largura, altura) { par(mar = c(0,0,0,0)); plot.new(); plot.window(c(0, largura), c(0, altura)); polygon(c(0, 9, 9), c(0, 0, 9), col = cor) }',
      { valores: { cor: '#ff0000' }, moldura: { x: 0, y: 0, largura: 101.6, altura: 50.8, alturaAutomatica: false } });
    expect(x).toMatchObject({ status: 'ok', partes: [], erros: [], avisos: [] });
    const svg = await doDisco(s.pasta, x.graficos[0]!);
    expect(svg).toMatch(/viewBox="0 0 288 144"/);
    expect(svg).toMatch(/rgb\(100%, 0%, 0%\)/);
    expect(svg).not.toMatch(/<rect[^>]*fill="(?:white|rgb\(100%, 100%, 100%\))"/);
  }, 30000);

  it('texto, tabela, caixa e várias partes', async () => {
    expect((await um('f <- function(n = 3) c("<b>", paste(n, "maçãs"))')).partes).toEqual([{ tipo: 'texto', paragrafos: ['<b>', '3 maçãs'] }]);
    expect((await um('f <- function() data.frame(mes = c("jan", "fev"), n = c(1.5, NA))')).partes).toEqual([{ tipo: 'tabela', linhas: [['mes', 'n'], ['jan', '1.5'], ['fev', 'NA']], numericas: [false, true] }]);
    expect((await um('f <- function() data.frame(a = 1)')).partes).toEqual([{ tipo: 'tabela', linhas: [['a'], ['1']], numericas: [true] }]);
    expect((await um('f <- function() head(mtcars, 1)[1:2]')).partes).toEqual([{ tipo: 'tabela', linhas: [['', 'mpg', 'cyl'], ['Mazda RX4', '21', '6']], numericas: [false, true, true] }]);
    const partes = (await um('f <- function(t = "Definição") juntar(caixa(t, "a < b", data.frame(x = 1), cor = "#336600"), "fim")')).partes!;
    expect(partes.map(p => p.tipo)).toEqual(['html', 'texto']);
    expect(partes[0]).toMatchObject({ html: expect.stringMatching(/<strong>Definição<\/strong><p>a &lt; b<\/p><table>/), css: expect.stringContaining('color: #336600') });
  }, 30000);

  it('desenho e texto juntos', async () => {
    const x = await um('f <- function() { plot(1:3); "legenda" }');
    expect([x.graficos.length, x.partes]).toEqual([1, [{ tipo: 'texto', paragrafos: ['legenda'] }]]);
  }, 30000);

  it('texto do ajuste chega igual, com aspas, barra, quebra e acento', async () => {
    const texto = 'diz "oi" \\ d\'água\nç 😀 `x` {{a}}';
    expect((await um('f <- function(t = "a") t', { valores: { t: texto } })).partes).toEqual([{ tipo: 'texto', paragrafos: [texto] }]);
  }, 30000);

  it('erros: linha da função, sintaxe, pacote que falta, variável e nada devolvido', async () => {
    const erro = async (c: string) => (await um(c)).erros;
    expect(await erro('f <- function(n = 1) {\n  x <- n\n  stop("fim")\n}')).toEqual([{ mensagem: 'fim', linha: 3 }]);
    expect(await erro('f <- function() {\n  naoexiste + 1\n}')).toEqual([{ mensagem: expect.stringMatching(/naoexiste/), linha: 2 }]);
    expect(await erro('f <- function() {\n  1 +\n}')).toEqual([{ mensagem: expect.stringContaining('<text>:3'), linha: 3 }]);
    expect(await erro('library(pacoteausente)\nf <- function() 1')).toEqual([{ mensagem: expect.stringContaining('pacoteausente'), linha: 1 }]);
    expect(await erro('f <- function(dados) dados')).toEqual([{ mensagem: expect.stringContaining('variável do ajuste “Dados”'), linha: 1 }]);
    expect(await erro('f <- function() { x <- 1 }')).toEqual([{ mensagem: expect.stringContaining('não desenhou nem devolveu'), linha: 1 }]);
    expect(await erro('x <- 1')).toEqual([{ mensagem: expect.stringContaining('Escreva uma função'), linha: 1 }]);
    expect(await erro('f <- function() new.env()')).toEqual([{ mensagem: expect.stringContaining('environment'), linha: 1 }]);
  }, 60000);

  it('o item enxerga o documento e não muda nada nele', async () => {
    const antes = bloco('a', 'vendas <- c(1, 2, 3)\nset.seed(7)'), depois = bloco('c', 'runif(1)\nls()\nvendas\ngetOption("digits")\n"package:splines" %in% search()\nbasename(getwd()) == basename(normalizePath("."))');
    const mau = item('b', 'aux <- function() 1\nf <- function(dados, sorteio = 5) { soma <- sum(dados); vendas <<- 0; novo <<- 1; rm(list = "vendas", envir = globalenv()); options(digits = 3); library(splines); setwd(tempdir()); runif(5); soma }', { valores: { dados: 'vendas' } });
    const com = (await s.testar(documento(antes, mau, depois))).resultados, sem = (await s.testar(documento(antes, depois))).resultados;
    expect(com['b']).toMatchObject({ status: 'ok', partes: [{ tipo: 'texto', paragrafos: ['6'] }] });
    expect(com['c']!.saida).toEqual(sem['c']!.saida);
    expect(com['c']!.saida[1]).toBe('[1] "vendas"');
  }, 60000);

  it('o mesmo sorteio dá o mesmo resultado', async () => {
    const f = 'f <- function(sorteio = 1) round(runif(1), 6)', v = async (sorteio: number) => (await um(f, { valores: { sorteio } })).partes;
    expect(await v(4)).toEqual(await v(4));
    expect(await v(4)).not.toEqual(await v(5));
  }, 60000);

  it('laço sem fim para no limite, e os outros blocos continuam funcionando depois', async () => {
    const pasta = await abrirSessao();
    try {
      const fim = new Promise<string>(ok => { const { sessao } = pasta; void pasta.testar(documento(item('b', 'f <- function() repeat {}'))).then(x => ok(x.resultados['b']!.status)); void sessao; });
      expect(await fim).toBe('tempo');
      expect((await pasta.testar(documento(bloco('a', '1 + 1')))).resultados['a']!.saida).toEqual(['[1] 2']);
    } finally { pasta.sessao.encerrar(); }
  }, 60000);

  it('roda só o item, com as variáveis do lugar dele', async () => {
    const f = 'f <- function(x = 1) x * vezes', blocos = (x: number) => documento(item('capa', 'g <- function(t = "a") t'), bloco('a', 'vezes <- 10'), item('b', f, { valores: { x } }), bloco('c', 'vezes <- 99'));
    await s.testar(blocos(1));
    const so = (p: ReturnType<typeof blocos>, ids: string[]) => s.testarSo(p, ids);
    const x = await so(blocos(3), ['b']);
    expect([Object.keys(x.resultados), x.resultados['b']!.partes]).toEqual([['b'], [{ tipo: 'texto', paragrafos: ['30'] }]]);
    // Sem o que vem antes, roda tudo.
    const novo = documento(item('capa', 'g <- function(t = "a") t'), bloco('a', 'vezes <- 2'), item('b', f));
    expect(Object.keys((await so(novo, ['b'])).resultados)).toEqual(['capa', 'a', 'b']);
    // O primeiro do documento também roda sozinho.
    const capa = await so({ ...novo, secoes: [{ ...novo.secoes[0]!, blocos: [item('capa', 'g <- function(t = "a") ls(globalenv())', { valores: { t: 'z' } }), ...novo.secoes[0]!.blocos.slice(1)] }] }, ['capa']);
    expect(Object.keys(capa.resultados)).toEqual(['capa']);
    expect(capa.resultados['capa']!.partes).toEqual([]);
  }, 60000);

  it('um desenho enorme vira PNG transparente', async () => {
    const x = await um('f <- function() { plot.new(); points(runif(40000), runif(40000)) }');
    expect(x.graficos[0]).toMatch(/b-1\.png\?/);
  }, 60000);

  it('um desenho com uma imagem dentro vira PNG transparente: o SVG dele é lento de pintar', async () => {
    const x = await um('f <- function() { par(mar = c(0,0,0,0)); plot.new(); rasterImage(as.raster(matrix(c("#ff0000", "#00000000"), 1)), 0, 0, 1, 1) }');
    expect(x).toMatchObject({ status: 'ok', erros: [] });
    expect(x.graficos[0]).toMatch(/b-1\.png\?/);
    const png = await readFile(join(s.pasta, decodeURIComponent(new URL(x.graficos[0]!).pathname.split('/').slice(2).join('/'))));
    // Byte 25: tipo de cor. 6 é cor com transparência; 3 é paleta, e aí a transparência vem em tRNS.
    expect(png[25] === 6 || png[25] === 4 || png.includes('tRNS')).toBe(true);
  }, 60000);

  it('no PDF sai o mesmo, e o erro traz o nome do item', async () => {
    const p = documento(bloco('a', 'x <- 2\nset.seed(1)'), item('b', 'f <- function(n) { plot(n); juntar("t < 1", caixa("T", "c`d")) }', { valores: { n: 'x' } }), bloco('c', 'runif(1)\nls()'));
    const { md, erro, pasta, lugar } = await compilar(p);
    expect(erro).toBeUndefined();
    expect(md).not.toContain('plot(n)');
    const html = await montarItens(md, async t => t);
    expect(html).toContain('t &#60; 1');
    expect(html).toContain('c`d');
    const src = /<img src="([^"]+\.svg)"/.exec(html)![1]!;
    expect(await readFile(join(pasta, src), 'utf8')).toContain('<svg');
    expect(src).toContain(lugar.split('/').at(-1));
    const editor = (await s.testar(p)).resultados['c']!.saida;
    expect(editor[1]).toBe('[1] "x"');
    expect(md).toContain(editor.join('\n').replaceAll('"', '"'));
    expect((await compilar(documento(item('b', 'f <- function() {\n  stop("ai")\n}')))).falha).toMatchObject({ bloco: 'b', mensagem: 'Meu item: ai', linha: 2 });
  }, 60000);

  it('o .qmd levado roda com knitr, sem o app', async () => {
    const pasta = await novaPasta(), arquivo = join(pasta, 'levado.qmd');
    await mkdir(pasta, { recursive: true });
    const p = documento(bloco('a', 'x <- 2\nset.seed(1)'), item('b', 'f <- function(n, sorteio = 3) { plot(n); juntar("texto", caixa("T", "c")) }', { valores: { n: 'x' } }), item('d', 'g <- function() data.frame(q = 1)'), bloco('c', 'runif(1)'));
    await writeFile(arquivo, projetoParaQmd(p, {}, await readFile(resolve('r/ajudantes.R'), 'utf8')));
    await executar(r!, ['--vanilla', '-e', 'knitr::knit("levado.qmd", output = "levado.md", quiet = TRUE)'], { pasta });
    const md = await readFile(join(pasta, 'levado.md'), 'utf8');
    expect(md).toContain('<p>texto</p>');
    expect(md).toContain('shadowrootmode');
    expect(md).toMatch(/<table[\s\S]*q/);
    expect(md).toMatch(/figure\/b-1/);
    expect(md).toContain('0.2655087');
  }, 60000);
});
