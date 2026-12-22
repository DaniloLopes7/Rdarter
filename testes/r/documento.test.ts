import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import { paginaCss, projetoParaHtml } from '../../nucleo/json-para-qmd';
import type { Bloco, Moldura, Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { bloco, compilar, comSecoes, documento, pandoc, paraHtml, r, testarUmaVez } from './base';

// Para olhar as páginas: RDARTER_PROVAS=/uma/pasta npx vitest run testes/r/documento.test.ts
const provas = process.env['RDARTER_PROVAS'];
const navegador = await chromium.launch({ channel: 'chrome', chromiumSandbox: true }).catch((e: Error) => { console.warn('Chrome ausente. As páginas impressas não foram conferidas. ' + e.message); });
const carregar = createRequire(import.meta.url);
const fontes = (await Promise.all(['Tinos', 'Inter', 'JetBrains Mono'].flatMap(nome => [400, 700].flatMap(peso => ['normal', 'italic'].map(async estilo => {
  const p = nome.toLowerCase().replace(' ', '-');
  return `@font-face{font-family:"${nome}";font-weight:${peso};font-style:${estilo};src:url(data:font/woff2;base64,${await readFile(carregar.resolve(`@fontsource/${p}/files/${p}-latin-${peso}-${estilo}.woff2`), 'base64')})}`;
}))))).join('\n');

interface Lugar { x: number; y: number; largura: number; altura: number }
/** Mesmo CSS e mesma ordem de app/gerar-pdf.ts, na largura útil da folha. */
async function abrir(p: Projeto, corpo: string, pasta: string, nome: string) {
  const css = await readFile(resolve('estilos/documento.css'), 'utf8');
  const arquivo = join(pasta, nome + '.html');
  await writeFile(arquivo, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${fontes}\n${css}\n${paginaCss(p.pagina, p.titulo, '21/12/2026')}</style></head><body>${corpo}</body></html>`);
  const pagina = await (navegador as Browser).newPage({ viewport: { width: 658, height: 900 } });
  await pagina.goto(pathToFileURL(arquivo).href);
  await pagina.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await document.fonts.ready; });
  return pagina;
}
const lugares = (pagina: Page) => pagina.evaluate(() => Object.fromEntries([...document.querySelectorAll('.bloco')].map(b => {
  const de = (n: Element) => { const c = n.getBoundingClientRect(); return { x: c.x, y: c.y + scrollY, largura: c.width, altura: c.height }; };
  return [b.id, { ...de(b), partes: [...b.children].map(de) }];
})));
async function imprimir(pagina: Page, nome: string) {
  // Conteúdo mais largo que a folha faz o Chromium reduzir todas as páginas.
  expect(await pagina.evaluate(() => [...document.querySelectorAll('.fluxo')].filter(p => p.scrollWidth > p.clientWidth).length)).toBe(0);
  const pdf = await pagina.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  if (provas) { await mkdir(provas, { recursive: true }); await writeFile(join(provas, nome + '.pdf'), pdf); }
  return pdf;
}
const folhas = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;
const locais = (rs: Record<string, ResultadoDeBloco>, pasta: string) => Object.fromEntries(Object.entries(rs).map(([id, x]) => [id,
  { ...x, graficos: x.graficos.map(g => pathToFileURL(join(pasta, decodeURIComponent(new URL(g).pathname.split('/').slice(2).join('/')))).href) }]));
const comMoldura = (b: Bloco, x: number, y: number, largura: number, altura?: number): Bloco =>
  ({ ...b, moldura: { x, y, largura, altura: altura ?? 5, alturaAutomatica: altura === undefined } satisfies Moldura });

describe.skipIf(!r || !pandoc || !navegador)('do projeto ao PDF', () => {
  beforeAll(() => { if (provas) console.info('Páginas em ' + provas); });
  afterAll(async () => { await navegador?.close(); });

  it.each([['relatorio', EXEMPLO_RELATORIO, 2], ['painel', EXEMPLO_PAINEL, 2]] as const)('exemplo %s: o knitr e a Prévia dão as mesmas páginas', async (nome, exemplo, paginas) => {
    const p = structuredClone(exemplo);
    // O exemplo traz um erro de propósito, para mostrar a correção.
    for (const b of p.secoes.flatMap(s => s.blocos)) if (b.tipo === 'codigo') b.r = b.r.replace('round(media, 1)', 'round(mean(vendas), 1)');
    const { resultados, pasta } = await testarUmaVez(p);
    const { lugar, erro } = await compilar(p, pasta);
    expect(erro).toBeUndefined();
    const doKnitr = await abrir(p, await paraHtml(lugar, pasta), pasta, nome);
    const daPrevia = await abrir(p, projetoParaHtml(p, {}, locais(resultados, pasta), t => t), pasta, nome + '-previa');
    expect(await lugares(doKnitr)).toEqual(await lugares(daPrevia));
    const [a, b] = [await imprimir(doKnitr, nome), await imprimir(daPrevia, nome + '-previa')];
    expect([folhas(a), folhas(b)]).toEqual([paginas, paginas]);
    await Promise.all([doKnitr.close(), daPrevia.close()]);
  }, 60000);

  it('página livre: posição em milímetros, elemento e gráfico na moldura fixa', async () => {
    const cartao: Bloco = { tipo: 'elemento', id: 'cartao', modelo: 'm', campos: {}, copia: { html: '<section>oi</section>', css: 'section { background: #0f4c81 }' } };
    const p = comSecoes({ id: 's', modo: 'livre', blocos: [
      comMoldura(cartao, 18, 113, 60, 50), comMoldura(bloco('g', 'plot(1)'), 90, 113, 100, 78),
      comMoldura(bloco('apertado', Array.from({ length: 12 }, (_, i) => 'x' + i + ' <- 1').join('\n') + '\nplot(1)'), 18, 200, 80, 40)] });
    const { lugar, pasta } = await compilar(p), pagina = await abrir(p, await paraHtml(lugar, pasta), pasta, 'livre');
    const mm = await pagina.evaluate(() => {
      const c = (n: Element) => { const r = n.getBoundingClientRect(), mm = 25.4 / 96; return { x: r.x * mm, y: r.y * mm, largura: r.width * mm, altura: r.height * mm }; };
      const cartao = document.querySelector('#cartao [data-modelo]')!;
      return { moldura: c(document.querySelector('.moldura')!), elemento: c(cartao), fundo: c(cartao.shadowRoot!.querySelector('section')!), apertado: c(document.querySelector('#apertado .grafico')!) };
    });
    const perto = (a: Lugar, b: Lugar) => { for (const k of ['x', 'y', 'largura', 'altura'] as const) expect(Math.abs(a[k] - b[k])).toBeLessThan(0.1); };
    perto(mm.moldura, { x: 18, y: 113, largura: 60, altura: 50 });
    perto(mm.elemento, mm.moldura);
    perto(mm.fundo, mm.moldura);
    expect(mm.apertado.altura).toBeGreaterThanOrEqual(15.2);
    await pagina.close();
  }, 30000);

  it('texto, título e tabela com a medida da tela', async () => {
    const p = documento(
      { tipo: 'texto', id: 'titulo', html: '<p>Título</p>', estilo: { negrito: true, tamanho: 21 } },
      { tipo: 'texto', id: 'espacos', html: '<p>a          b</p><p></p><ul><li><p>item</p></li><li>item</li></ul>' },
      { tipo: 'texto', id: 'grande', html: '<p>Capa</p>', estilo: { negrito: true, tamanho: 30 } },
      { tipo: 'tabela', id: 'tab', linhas: [['A', 'Uma coluna com texto bem comprido', 'C'], ['', '', ''], ['1']], estilo: { alinhamento: 'center' } });
    const { lugar, pasta } = await compilar(p), pagina = await abrir(p, await paraHtml(lugar, pasta), pasta, 'textos');
    const m = await pagina.evaluate(() => {
      const de = (s: string) => document.querySelector(s)!, y = (s: string) => de(s).getBoundingClientRect(), intervalo = document.createRange();
      intervalo.selectNodeContents(de('#espacos p'));
      return {
        titulo: [y('#titulo h2').top - y('#titulo').top, y('#grande h1').top - y('#grande').top], espacos: intervalo.getBoundingClientRect().width,
        vazia: y('#espacos p:nth-child(2)').height, itens: y('#espacos li:nth-child(2)').top - y('#espacos li').bottom,
        colunas: [...document.querySelectorAll('#tab th')].map(c => c.getBoundingClientRect().left - y('#tab').left),
        largura: y('#tab').width, linhas: [...document.querySelectorAll('#tab tr')].map(l => l.getBoundingClientRect().height), celulas: document.querySelectorAll('#tab tr:last-child td').length,
        alinhada: getComputedStyle(de('#tab th')).textAlign,
      };
    });
    expect(m.titulo).toEqual([14, 0]);
    expect(m.espacos).toBeGreaterThan(50);
    expect(m.vazia).toBeCloseTo(24.65, 1);
    expect(m.itens).toBe(0);
    // Três colunas iguais com 36 px entre elas, como gradeDaTabela() no editor.
    for (const [i, x] of m.colunas.entries()) expect(x).toBeCloseTo(i * (m.largura + 36) / 3, 0);
    expect(m.linhas[1]).toBeCloseTo(24.65 + 17, 0);
    expect([m.celulas, m.alinhada]).toEqual([3, 'center']);
    await pagina.close();
  }, 30000);

  it('livre, fluxo de várias folhas com tabela de 200 linhas, e livre: folhas certas', async () => {
    const forma: Bloco = { tipo: 'forma', id: 'f1', forma: 'retangulo' };
    const p = comSecoes({ id: 'a', modo: 'livre', rodape: false, blocos: [comMoldura(forma, 0, 0, 210, 297)] },
      { id: 'b', modo: 'fluxo', blocos: [{ tipo: 'tabela', id: 't', linhas: Array.from({ length: 201 }, (_, i) => ['Linha ' + i, 'á']) }] },
      { id: 'c', modo: 'livre', blocos: [comMoldura({ ...forma, id: 'f2' }, 18, 18, 60, 40)] });
    const { lugar, pasta } = await compilar(p), pagina = await abrir(p, await paraHtml(lugar, pasta), pasta, 'longo');
    const pdf = await imprimir(pagina, 'longo');
    // 201 linhas de 41,65 px em folhas de 971 px, com o cabeçalho repetido em cada uma.
    expect(folhas(pdf)).toBe(2 + Math.ceil(200 / 22));
    await pagina.close();
  }, 30000);
});
