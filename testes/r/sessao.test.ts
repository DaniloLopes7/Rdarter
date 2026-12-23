import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BlocoCodigo, ResultadoDeBloco } from '../../nucleo/tipos';
import { abrirSessao, bloco, documento, r } from './base';

const vivos = (comando: string) => execFileSync('ps', ['-eo', 'args'], { encoding: 'utf8' }).split('\n').filter(l => l.trim() === comando);
const naPasta = (pasta: string) => execFileSync('sh', ['-c', 'for p in /proc/[0-9]*; do [ "$(readlink $p/cwd 2>/dev/null)" = "$1" ] && echo $p; done; true', 'sh', pasta], { encoding: 'utf8' }).trim();

describe.skipIf(!r)('sessão do R', () => {
  let s: Awaited<ReturnType<typeof abrirSessao>>;
  beforeAll(async () => { s = await abrirSessao(); });
  afterAll(() => s.sessao.encerrar());
  const um = async (codigo: string, mais?: Partial<BlocoCodigo>): Promise<ResultadoDeBloco> => (await s.testar(documento(bloco('b', codigo, mais)))).resultados['b']!;

  it('variáveis e funções passam de um bloco para o outro, como no PDF', async () => {
    const { resultados } = await s.testar(documento(bloco('a', 'f <- function() x'), bloco('b', 'x <- 5\nf()'), bloco('c', 'x <<- 6\nf()'), bloco('d', 'rm(list = ls())\nls()')));
    expect([resultados['b']?.saida, resultados['c']?.saida, resultados['d']?.saida]).toEqual([['[1] 5'], ['[1] 6'], ['character(0)']]);
    expect(Object.values(resultados).map(x => x.status)).toEqual(['ok', 'ok', 'ok', 'ok']);
  }, 30000);

  it('testa a partir do bloco alterado, e a variável apagada deixa de existir', async () => {
    const antes = [bloco('a', 'x <- 2\nf <- function() x'), bloco('des', 'x <- 40', { executar: false })];
    await s.testar(documento(...antes, bloco('b', 'y <- 7\nx <- 3'), bloco('c', 'f() + y')));
    const { resultados } = await s.testar(documento(...antes, bloco('b', 'x <- 4\nexists("y")'), bloco('c', 'f()\ny')), 'b');
    expect(Object.keys(resultados)).toEqual(['b', 'c']);
    expect(resultados['b']?.saida).toEqual(['[1] FALSE']);
    expect(resultados['c']).toMatchObject({ status: 'erro', saida: ['[1] 4'], erros: [{ linha: 2, mensagem: expect.stringMatching(/'y' não encontrado/) }] });
    const volta = await s.testar(documento(...antes, bloco('b', 'x')), 'b');
    expect(volta.resultados['b']?.saida).toEqual(['[1] 2']);
  }, 30000);

  it('o bloco desligado não roda e não mostra nada', async () => {
    expect(await um('stop("não")', { executar: false })).toEqual({ status: 'ok', saida: [], avisos: [], erros: [], graficos: [] });
  }, 30000);

  it('erro em cada posição, erro de sintaxe e código depois do erro', async () => {
    for (const n of [1, 15, 30]) {
      const codigo = Array.from({ length: 30 }, (_, i) => i + 1 === n ? 'stop("fim")' : 'i <- ' + i).join('\n');
      expect((await um(codigo)).erros).toEqual([{ mensagem: 'fim', linha: n }]);
    }
    expect(await um('stop("a")\nprint(4)')).toMatchObject({ status: 'erro', saida: ['[1] 4'] });
    const sintaxe = (await um('1\n2\n3 +')).erros;
    expect(sintaxe).toEqual([{ linha: 3, mensagem: expect.stringMatching(/^<text>:4:0: .*(inesperado|unexpected)/) }]);
  }, 60000);

  it('avisos, mensagens e acentos, em português', async () => {
    expect(await um('x <- as.numeric("ç")\nmessage("ação 😀")\ncat("sem quebra")\ncat(" fim\\n")\nlog("a")')).toMatchObject({
      avisos: [{ linha: 1, mensagem: 'NAs introduzidos por coerção' }],
      saida: ['ação 😀', 'sem quebra fim'],
      erros: [{ linha: 5, mensagem: expect.stringMatching(/^argumento não.numérico para função matemática$/) }],
    });
  }, 30000);

  it('vários gráficos, gráfico pequeno e par() da pessoa', async () => {
    const png = async (endereco: string) => { const b = await readFile(join(s.pasta, decodeURIComponent(new URL(endereco).pathname.split('/').slice(2).join('/')))); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    const varios = await um('plot(1:3)\nabline(h = 1)\nhist(c(1, 2, 2))\npar(mfrow = c(1, 2))\nplot(1)\nplot(2)');
    expect([varios.status, varios.graficos.length]).toEqual(['ok', 3]);
    expect(await png(varios.graficos[0]!)).toEqual([2055, 1274]);
    const mini = await um('barplot(c(a = 1, b = 2))', { moldura: { x: 0, y: 0, largura: 30, altura: 25, alturaAutomatica: false }, mostrarCodigo: false });
    expect([mini.status, mini.graficos.length]).toEqual(['ok', 1]);
    expect(await png(mini.graficos[0]!)).toEqual([354, 295]);
  }, 30000);

  it('quit() é erro só daquele bloco, e o teste seguinte abre outra sessão', async () => {
    const { resultados, falha } = await s.testar(documento(bloco('a', 'x <- 1'), bloco('b', 'quit()'), bloco('c', 'x')));
    expect(falha).toBeUndefined();
    expect(Object.keys(resultados)).toEqual(['a', 'b']);
    expect(resultados['b']).toMatchObject({ status: 'erro', erros: [{ linha: 1, mensagem: expect.stringContaining('encerrou o R') }] });
    const depois = await s.testar(documento(bloco('a', 'x <- 1'), bloco('b', 'x')), 'b');
    expect(depois.resultados['a']?.status).toBe('ok');
    expect(depois.resultados['b']?.saida).toEqual(['[1] 1']);
    expect((await um('tools::pskill(Sys.getpid(), 9)\nSys.sleep(1)')).erros[0]?.mensagem).toContain('encerrou o R');
  }, 30000);

  it('laço infinito para no prazo, com os processos que abriu, e a sessão seguinte funciona', async () => {
    await um('1');
    const inicio = Date.now();
    const { resultados } = await s.testar(documento(bloco('b', 'system("sleep 98761 &")\nrepeat {}', { tempoLimite: 1 }), bloco('c', '1')));
    expect(Date.now() - inicio).toBeLessThan(4000);
    expect(resultados).toEqual({ b: { status: 'tempo', saida: [], avisos: [], graficos: [], erros: [{ linha: 1, mensagem: 'O bloco passou de 1 segundos' }] } });
    expect(vivos('sleep 98761')).toEqual([]);
    expect((await um('2')).saida).toEqual(['[1] 2']);
  }, 30000);

  it('mensagens no meio do caminho não são confundidas com o resultado', async () => {
    const codigo = 'for (i in 1:3) signalCondition(structure(list(message = "x"), class = c("callr_message", "condition")))\n"fim"';
    expect(await um(codigo)).toMatchObject({ status: 'ok', saida: ['[1] "fim"'] });
    expect(await um('if (requireNamespace("cli", quietly = TRUE)) cli::cli_text("oi") else message("oi")')).toMatchObject({ status: 'ok', saida: ['oi'] });
  }, 30000);

  it('saída enorme de system() e de print() não trava', async () => {
    const inicio = Date.now();
    expect(await um('system("head -c 20000000 /dev/zero | tr \'\\\\0\' a; head -c 20000000 /dev/zero >&2")\n"fim"')).toMatchObject({ status: 'ok', saida: ['[1] "fim"'] });
    expect(Date.now() - inicio).toBeLessThan(8000);
    const { saida } = await um('cat(strrep("á", 2e6))');
    expect(saida[0]).toHaveLength(2e6);
    expect((await um('cat("a\\xffb")')).saida).toEqual(['a<ff>b']);
  }, 60000);

  it('o que a pessoa redefine não atrapalha o app', async () => {
    const { resultados } = await s.testar(documento(bloco('a', 'c <- function(...) stop("meu")\nlist <- 1\nT <- 0\nfotos <- 1\npar <- paste <- 3'), bloco('b', 'fotos'), bloco('d', 'plot(1:2)')));
    expect(Object.values(resultados).map(x => x.status)).toEqual(['ok', 'ok', 'ok']);
    expect(resultados['b']?.saida).toEqual(['[1] 1']);
  }, 30000);

  it('cancelar não deixa processo do R vivo', async () => {
    await um('1');
    const espera = s.testar(documento(bloco('b', 'system("sleep 98762 &")\nsystem("sleep 98762")')));
    await expect.poll(() => vivos('sleep 98762').length, { timeout: 8000 }).toBeGreaterThan(1);
    expect(naPasta(s.pasta)).not.toBe('');
    s.sessao.cancelar();
    expect((await espera).cancelado).toBe(true);
    await expect.poll(() => vivos('sleep 98762').length + naPasta(s.pasta), { timeout: 2000 }).toBe('0');
  }, 30000);
});

it.skipIf(!r)('no cartão, cada saída diz a linha de onde veio e cabe na largura dele', async () => {
  const s = await abrirSessao();
  try {
    const p = documento(bloco('a', 'x <- 2\nx + 1\n30:1', { aparencia: 'cartao', estilo: { tamanhoCodigo: 10.5 } }), bloco('b', 'getOption("width")'), bloco('c', 'options(width = 60)', { aparencia: 'cartao' }), bloco('d', 'getOption("width")'));
    const { resultados } = await s.testar(p), a = resultados['a']!;
    expect(a.linhas).toEqual([2, 3]);
    expect(Math.max(...a.saida.join('\n').split('\n').map(l => l.length))).toBeLessThanOrEqual(80);
    expect(a.saida[1]!.split('\n')[1]).toMatch(/^\[26\]/);
    // Fora do cartão a largura é a de sempre, a não ser que a pessoa escolha outra.
    expect([resultados['b']!.saida, resultados['d']!.saida]).toEqual([['[1] 75'], ['[1] 60']]);
  } finally { s.sessao.encerrar(); }
}, 30000);
