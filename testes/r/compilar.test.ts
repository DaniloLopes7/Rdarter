// @vitest-environment jsdom
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projetoParaHtml, projetoParaQmd } from '../../nucleo/json-para-qmd';
import type { Bloco, Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { bloco, compilar, comSecoes, documento, novaPasta, pandoc, paraHtml, r, testarUmaVez } from './base';

const ler = (html: string) => new DOMParser().parseFromString(html, 'text/html');
/** O que se lê em cada bloco: textos, inclusive os de dentro do elemento, e o tamanho de cada gráfico. */
function visivel(html: string) {
  const doc = ler(html);
  for (const t of doc.querySelectorAll('template')) t.replaceWith(t.content);
  doc.querySelectorAll('style').forEach(s => s.remove());
  return Object.fromEntries([...doc.querySelectorAll('.bloco')].map(b => [b.id,
    [...b.querySelectorAll('pre, p, h1, h2, td, th, figcaption, section, .grafico')].map(n => n.className + '|' + n.textContent)]));
}
const daPrevia = (p: Projeto, resultados: Record<string, ResultadoDeBloco> = {}) => visivel(projetoParaHtml(p, {}, resultados, t => t));

describe.skipIf(!r)('knitr', () => {
  it('informa o bloco, a linha e a mensagem do erro, sem depender do que o knitr escreve', async () => {
    const { falha, erro } = await compilar(documento(bloco('antes', 'x <- 1'), bloco('exemplo', 'y <- 2\n\nstop("falha é esperada")')));
    expect(falha).toEqual({ etapa: 'knitr', bloco: 'exemplo', mensagem: 'falha é esperada', linha: 3 });
    expect(erro?.message).toContain('falha é esperada');
  }, 30000);
  it('a mensagem chega mesmo quando system() deixa uma linha aberta', async () => {
    const { falha } = await compilar(documento(bloco('b', 'system("printf sem-quebra")\nstop("falha")')));
    expect(falha).toMatchObject({ bloco: 'b', mensagem: 'falha' });
  }, 30000);
  it('quit() vira erro do bloco, e não um documento pela metade', async () => {
    const { falha } = await compilar(documento(bloco('a', '1'), bloco('b', 'quit()')));
    expect(falha).toMatchObject({ bloco: 'b', mensagem: expect.stringContaining('encerrou o R') });
  }, 30000);
  it('bloco sem fim para no limite dele, com a mensagem do editor e sem deixar processo', async () => {
    const inicio = Date.now(), { falha } = await compilar(documento(bloco('a', '1'), bloco('b', 'system("sleep 4321 &")\nrepeat {}', { tempoLimite: 1 }), bloco('c', '1')));
    expect(falha).toMatchObject({ bloco: 'b', mensagem: 'O bloco passou de 1 segundos' });
    expect(Date.now() - inicio).toBeLessThan(10_000);
    if (process.platform === 'linux') expect(spawnSync('pgrep', ['-f', '^sleep 4321$']).status).toBe(1);
  }, 30000);
  it('o erro chega mesmo depois de muita saída de outro programa', async () => {
    for (let i = 0; i < 6; i++) {
      const { falha } = await compilar(documento(bloco('b', 'system("yes abcdefghij | head -c 8000000")\nstop("mensagem certa")')));
      expect(falha).toMatchObject({ bloco: 'b', mensagem: 'mensagem certa' });
    }
  }, 60000);
  it('programa em segundo plano que não para de escrever não segura o fim', async () => {
    const inicio = Date.now(), { falha } = await compilar(documento(bloco('b', 'system("exec yes rdarter-sem-fim", wait = FALSE)\nstop("fim")')));
    expect(falha?.mensagem).toBe('fim');
    expect(Date.now() - inicio).toBeLessThan(8000);
    if (process.platform === 'linux') expect(spawnSync('pgrep', ['-f', '^yes rdarter-sem-fim']).status).toBe(1);
  }, 30000);
  it('outro programa escrevendo ao mesmo tempo não parte a mensagem do erro', async () => {
    const p = documento(bloco('b', 'system("exec yes rdarter-no-meio", wait = FALSE)\nstop("fim")'));
    for (let i = 0; i < 2; i++) {
      const falhas = await Promise.all(Array.from({ length: 7 }, () => compilar(p).then(c => c.falha?.mensagem)));
      expect(falhas).toEqual(Array(7).fill('fim'));
    }
  }, 60000);
  it('com o app morto, o R do PDF para mesmo antes do limite', async () => {
    const pasta = await novaPasta(), lugar = await mkdtemp(join(pasta, '.rdarter/pdf-')), pai = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)']);
    await writeFile(join(lugar, 'documento.qmd'), projetoParaQmd(documento(bloco('b', 'writeLines(as.character(Sys.getpid()), "pid")\nrepeat {}')), {}));
    await writeFile(join(lugar, 'execucao.json'), JSON.stringify({ pai: pai.pid, inicio: 30, limites: { b: 60 } }));
    const supervisor = spawn(r!, ['--vanilla', resolve('r/supervisor.R'), join(lugar, 'execucao.json'), join(lugar, 'documento.qmd'), join(lugar, 'corpo.md')], { cwd: pasta, stdio: 'ignore' });
    const saiu = new Promise(f => supervisor.once('exit', f)), pid = () => readFile(join(pasta, 'pid'), 'utf8').then(Number, () => 0);
    while (!await pid()) await new Promise(f => setTimeout(f, 50));
    const vivo = async () => { try { process.kill(await pid(), 0); return true; } catch { return false; } };
    expect(await vivo()).toBe(true);
    pai.kill('SIGKILL');
    const inicio = Date.now();
    await saiu;
    expect(Date.now() - inicio).toBeLessThan(3000);
    expect(await vivo()).toBe(false);
  }, 30000);
  it('ids que o YAML leria como sim ou não continuam sendo o nome do bloco', async () => {
    const { falha } = await compilar(documento(bloco('yes', '1'), bloco('no', 'stop("x")')));
    expect(falha?.bloco).toBe('no');
  }, 30000);
});

const ATAQUE = '`r system("id")` `r stop(\'rodou\')`\n```{r}\nstop("rodou")\n```\n````{r x}\nstop("rodou")\n````';
describe.skipIf(!r || !pandoc)('documento inteiro', () => {
  it('nada fora do bloco de código é executado, e o texto continua igual', async () => {
    const blocos: Bloco[] = [
      { tipo: 'texto', id: 't', html: '<p>' + ATAQUE + '</p>' },
      { tipo: 'texto', id: 'h', html: '<p>Antes `r stop(1)`</p>', estilo: { negrito: true, tamanho: 21 } },
      { tipo: 'tabela', id: 'tab', linhas: [[ATAQUE, 'x'], ['`r stop(2)`', ATAQUE]] },
      { tipo: 'imagem', id: 'i', arquivo: 'a`r stop(3)`.png', descricao: ATAQUE, legenda: ATAQUE },
      { tipo: 'elemento', id: 'e', modelo: 'm`r stop(4)`', campos: { x: ATAQUE },
        copia: { html: '<p title="`r stop(5)`">{{x}}</p>', css: 'p::before { content: "`r stop(6)`" }\n```{r}\nstop(7)\n```\n' } },
    ];
    const p = documento(...blocos, bloco('c', 'cat("rodou só este")'));
    p.titulo = ATAQUE;
    const { erro, lugar, pasta, eventos } = await compilar(p);
    expect(erro).toBeUndefined();
    expect(eventos.map(e => e.bloco)).toEqual(['c']);
    const html = await paraHtml(lugar, pasta), previa = daPrevia(p);
    delete previa['c'];
    const pdf = visivel(html);
    expect(pdf['c']).toEqual(['fonte|cat("rodou só este")', 'resultado|rodou só este']);
    delete pdf['c'];
    expect(pdf).toEqual(previa);
    expect(pdf['t']![0]).toContain('```{r}\nstop("rodou")\n```');
    expect(html).not.toMatch(/uid=\d/);
    expect(ler(html).querySelector('img')?.getAttribute('src')).toBe('a`r stop(3)`.png');
  }, 30000);

  it('o PDF tem o mesmo código, a mesma saída e os mesmos gráficos do teste no editor', async () => {
    const codigos = {
      espacos: '\n# comentário  com   espaços\n\n\n    x <- c(1, 2)   # fim\n\tx\n\n',
      opcao: '#| eval: false\n#| label: outro\n"rodou"',
      cerca: 'cat("```\\n````{r}\\n<b>&amp; `r 1`\\n")\ny <- "\n```{r}\nstop()\n```\n"',
      mensagens: 'cat("a")\ncat("b\\n")\nmessage("ação")\nwarning("atenção: ", strrep("palavra ", 20))\nf <- function() warning("de f")\nf()\nprint("fim")',
      largura: '1:40\nsQuote("a")\nformat(Sys.time(), "%Y") > "2000"',
      camadas: 'plot(1:3)\nabline(h = 2)\nlines(3:1)\nplot(1:2)',
      fechou: 'plot(1:3)\ndev.off()',
      mudou: 'setwd(tempdir())\nplot(3:1)',
      mudou2: 'basename(getwd()) == basename(tempdir())\nls()',
      semente: 'set.seed(1)\nrnorm(3)\noptions(digits = 3)',
      opcoes: 'pi',
      global: 'g <<- 1\nexists("g", globalenv())\nmtcars[1:2, ]',
      vazio: '',
      cli: 'if (requireNamespace("cli", quietly = TRUE)) cli::cli_alert_success("feito")',
      gg: 'if (requireNamespace("ggplot2", quietly = TRUE)) ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg)) + ggplot2::geom_point()',
    };
    const p = comSecoes(
      { id: 's1', modo: 'fluxo', blocos: [...Object.entries(codigos).map(([id, c]) => bloco(id, c)),
        bloco('oculto', 'cat("não aparece")\nwarning("nem isto")\nmessage("nem isto")\nplot(1)', { mostrarResultado: false }),
        bloco('desligado', 'stop("não roda")', { executar: false }),
        bloco('semcodigo', '"só a saída"', { mostrarCodigo: false }),
        bloco('meia1', 'plot(1:9)', { largura: 'meia' }), bloco('meia2', 'hist(c(1, 2, 2, 3))', { largura: 'meia' })] },
      { id: 's2', modo: 'livre', blocos: [
        { ...bloco('mini', 'barplot(1:3)', { mostrarCodigo: false }), moldura: { x: 10, y: 10, largura: 30, altura: 25, alturaAutomatica: false } }] });
    const { resultados, pasta, falha } = await testarUmaVez(p);
    expect(falha).toBeUndefined();
    const { erro, lugar } = await compilar(p, pasta);
    expect(erro).toBeUndefined();
    const html = await paraHtml(lugar, pasta);
    expect(visivel(html)).toEqual(daPrevia(p, resultados));

    const noPdf = [...ler(html).querySelectorAll('.grafico img')].map(i => i.getAttribute('src')!);
    const noTeste = Object.entries(resultados).filter(([id]) => id !== 'oculto').flatMap(([, x]) => x.graficos.map(g => new URL(g).pathname.split('/').slice(2).map(decodeURIComponent).join('/')));
    expect(noPdf).toHaveLength(noTeste.length);
    for (const [i, src] of noPdf.entries()) {
      const [a, b] = await Promise.all([readFile(join(pasta, src)), readFile(join(pasta, noTeste[i]!))]);
      expect([src.split('/').at(-1), a.equals(b)]).toEqual([noTeste[i]!.split('/').at(-1), true]);
    }
    expect(resultados['camadas']?.graficos).toHaveLength(2);
    expect(resultados['mini']?.graficos).toHaveLength(1);
  }, 60000);

  it('erro de sintaxe e erro comum têm a mesma mensagem e a mesma linha no teste e no PDF', async () => {
    for (const codigo of ['x <- 1\ny <- 2\nx +', '\n\n# nada\nf(\n  1', 'x <- {\n 1\n}\nnaoexiste + 1', '1 +* 2']) {
      const p = documento(bloco('b', codigo));
      const [{ resultados }, { falha }] = [await testarUmaVez(p), await compilar(p)];
      const { mensagem, linha } = resultados['b']!.erros[0]!;
      expect({ mensagem, linha }).toEqual({ mensagem: falha?.mensagem, linha: falha?.linha });
    }
  }, 60000);
});
