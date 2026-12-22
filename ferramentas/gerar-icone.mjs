// Desenha recursos/icone.png e recursos/icones/ a partir da marca. Rode de novo só se a marca mudar: node ferramentas/gerar-icone.mjs
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const marca = await readFile('editor/marca/rdarter-simplificado.svg', 'base64'), navegador = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
try {
  const pagina = await navegador.newPage({ viewport: { width: 1024, height: 1024 } });
  await pagina.setContent(`<style>body{margin:0;background:transparent}div{position:absolute;inset:64px;border-radius:200px;background:#fff;display:grid;place-items:center}img{width:680px}</style><div><img src="data:image/svg+xml;base64,${marca}"></div>`);
  await pagina.locator('img').evaluate(i => i.decode());
  await mkdir('recursos/icones', { recursive: true });
  const grande = await pagina.screenshot({ path: 'recursos/icone.png', omitBackground: true });
  for (const lado of [16, 24, 32, 48, 64, 128, 256, 512]) {
    await pagina.setViewportSize({ width: lado, height: lado });
    await pagina.setContent(`<style>body{margin:0;background:transparent}img{display:block;width:${lado}px}</style><img src="data:image/png;base64,${grande.toString('base64')}">`);
    await pagina.locator('img').evaluate(i => i.decode());
    await pagina.screenshot({ path: `recursos/icones/${lado}x${lado}.png`, omitBackground: true });
  }
} finally { await navegador.close(); }
