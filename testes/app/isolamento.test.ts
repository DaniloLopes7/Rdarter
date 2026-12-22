import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import { afterAll, describe, expect, it } from 'vitest';
import { projetoParaHtml } from '../../nucleo/json-para-qmd';
import type { Bloco } from '../../nucleo/tipos';
import { projeto } from '../nucleo/base';

const navegador = await chromium.launch({ channel: 'chrome', chromiumSandbox: true }).catch((e: Error) => { console.warn('Chrome ausente. O isolamento dos elementos não foi conferido. ' + e.message); });
const estilo = await readFile('estilos/documento.css', 'utf8');
const emFluxo = (...blocos: Bloco[]) => ({ ...projeto(), secoes: [{ id: 's', modo: 'fluxo' as const, blocos }] });
const vermelho = '.t { background: #f00 } ';
const elemento = (css: string, html = '<div class="t">oi</div>'): Bloco => ({ tipo: 'elemento', id: 'e', modelo: 'm', campos: {}, copia: { html, css: vermelho + css } });
/** Área pintada de vermelho, em pontos da tela, e o lugar de cada bloco. */
async function desenhar(css: string, html?: string) {
  const pagina = await navegador!.newPage({ viewport: { width: 900, height: 700 } });
  const corpo = projetoParaHtml(emFluxo({ tipo: 'texto', id: 'antes', html: '<p>antes</p>' }, elemento(css, html), { tipo: 'texto', id: 'depois', html: '<p>depois</p>' }), {}, {}, t => t);
  await pagina.setContent(`<!doctype html><style>${estilo}</style><body style="padding: 250px 200px">${corpo}`);
  const lugares = await pagina.evaluate(() => Object.fromEntries(['antes', 'e', 'depois'].map(id => { const c = document.getElementById(id)!.getBoundingClientRect(); return [id, [c.x, c.y, c.width, c.height]]; })));
  const { data, width, height } = PNG.sync.read(await pagina.screenshot());
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (data[i]! > 240 && data[i + 1]! < 60 && data[i + 2]! < 60) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  await pagina.close();
  return { lugares, pintado: [x0, y0, x1, y1] as const };
}

describe.skipIf(!navegador)('o CSS de um elemento não sai do lugar dele', () => {
  afterAll(async () => { await navegador?.close(); });
  it.each([
    ':host { position: fixed !important; inset: 0; z-index: 2147483647; background: #f00 }', '.t { position: fixed; inset: 0; z-index: 99 }',
    '.t { position: absolute; inset: -3000px; z-index: 99 }', '.t { transform: scale(60) }', ':host { transform: scale(60) !important }',
    '.t { margin: -3000px; padding: 3000px }', ':host { margin: -3000px !important; padding: 3000px; background: #f00 }',
    '.t { box-shadow: 0 0 0 3000px #f00 }', ':host { outline: 3000px solid #f00 }',
  ])('%s', async css => {
    const { lugares: { antes, e, depois }, pintado: [x0, y0, x1, y1] } = await desenhar(css), [x, y, largura, altura] = e as [number, number, number, number];
    expect([antes![1], y]).toEqual([250, 250 + antes![3]! + 16]);
    expect(depois![1]).toBeGreaterThanOrEqual(y);
    expect(altura).toBeLessThan(100);
    // 48 px de folga para sombras.
    expect(x0).toBeGreaterThanOrEqual(x - 48); expect(y0).toBeGreaterThanOrEqual(Math.floor(y) - 48);
    expect(x1).toBeLessThan(x + largura + 48); expect(y1).toBeLessThanOrEqual(Math.ceil(y + altura) + 48);
  });
  it('parágrafo no começo e no fim do elemento não soma a margem à distância entre blocos; margem escolhida continua', async () => {
    const pagina = await navegador!.newPage();
    const medir = async (css: string) => {
      await pagina.setContent(`<!doctype html><style>${estilo}</style>${projetoParaHtml(emFluxo({ tipo: 'texto', id: 'antes', html: '<p>a</p>' }, elemento(css, '<p>um</p><p>dois</p>'), { tipo: 'texto', id: 'depois', html: '<p>d</p>' }), {}, {}, t => t)}`);
      return pagina.evaluate(() => {
        const [um, dois] = [...document.querySelector('[data-modelo]')!.shadowRoot!.querySelectorAll('p')].map(p => p.getBoundingClientRect());
        return [um!.top - document.getElementById('antes')!.getBoundingClientRect().bottom, dois!.top - um!.bottom, document.getElementById('depois')!.getBoundingClientRect().top - dois!.bottom].map(Math.round);
      });
    };
    expect(await medir('')).toEqual([16, 17, 16]);
    expect(await medir('p { margin: 5px 0 }')).toEqual([21, 5, 21]);
    await pagina.close();
  });
  it('sombra e etiqueta um pouco para fora continuam inteiras', async () => {
    const { lugares: { e }, pintado } = await desenhar('.t { position: relative; box-shadow: 0 10px 0 20px #f00 } .t b { position: absolute; top: -40px; left: 0; background: #f00 }', '<div class="t">oi<b>novo</b></div>');
    const [x, y, largura, altura] = e as [number, number, number, number];
    expect(pintado[0]).toBe(x - 20); expect(pintado[2]).toBe(x + largura + 19);
    expect(Math.abs(pintado[1] - (y - 40))).toBeLessThan(2); expect(Math.abs(pintado[3] - (y + altura + 30))).toBeLessThan(2);
  });
  it('a moldura só arredonda imagem: não corta a tabela nem a primeira letra do texto', async () => {
    const moldura = { x: 18, y: 18, largura: 60, altura: 30, alturaAutomatica: true };
    const pagina = await navegador!.newPage();
    await pagina.setContent(`<!doctype html><style>${estilo}</style>${projetoParaHtml(projeto({ tipo: 'tabela', id: 't', linhas: [['A'], ['1']], moldura }, { tipo: 'texto', id: 'x', html: '<p>x</p>', moldura }, { tipo: 'imagem', id: 'i', arquivo: 'a.png', moldura }), {}, {}, t => t)}`);
    expect(await pagina.evaluate(() => ['t', 'x', 'i'].map(id => getComputedStyle(document.getElementById(id)!.parentElement!).borderRadius))).toEqual(['0px', '0px', '14px']);
    await pagina.close();
  });
});
