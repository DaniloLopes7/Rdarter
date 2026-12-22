import type { CDPSession, Page } from '@playwright/test';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { caixaDe, centro, expect, test } from './apoio/base';

const pagina: Projeto['pagina'] = { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } };
const documento = (modo: 'fluxo' | 'livre', blocos: Bloco[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'Grande', pagina, secoes: [{ id: 's0', modo, blocos }] });
const mediana = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]!;
const pior = (l: number[], parte = 0.95) => [...l].sort((a, b) => a - b)[Math.floor(l.length * parte)]!;

/** Mede, dentro da janela, do evento até a tela pintada com o resultado dele. */
async function medir(page: Page, evento: 'keydown' | 'pointermove') {
  await page.evaluate(tipo => {
    const w = window as unknown as { tempos: number[] }; w.tempos = [];
    let pendente = false;
    addEventListener(tipo, () => {
      if (pendente) return;
      pendente = true;
      const inicio = performance.now(), canal = new MessageChannel();
      canal.port1.onmessage = () => { w.tempos.push(performance.now() - inicio); pendente = false; };
      requestAnimationFrame(() => canal.port2.postMessage(0));
    }, { capture: true });
  }, evento);
  return () => page.evaluate(() => (window as unknown as { tempos: number[] }).tempos);
}
const gasto = async (cdp: CDPSession, nome: string) => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === nome)!.value;

test('digitar com 100 blocos na página não trava', async ({ app, page }) => {
  await app.abrirProjeto(documento('fluxo', Array.from({ length: 100 }, (_, i): Bloco => i % 4 ? { tipo: 'texto', id: `t${i}`, html: `<p>Parágrafo ${i} com algumas palavras para ocupar a linha.</p>` } : { tipo: 'codigo', id: `t${i}`, r: `sum(c(${i}, 1))` })));
  await app.no('t50').click();
  await app.no('t50').getByRole('textbox', { name: /Texto|Código R/ }).click();
  await page.keyboard.press('Control+End');
  const tempos = await medir(page, 'keydown');
  await page.keyboard.type(' uma frase nova escrita sem parar', { delay: 25 });
  const t = await tempos();
  expect(t.length).toBeGreaterThan(20);
  expect(mediana(t), `por tecla: ${t.map(Math.round).join(' ')}`).toBeLessThan(50);
  expect(pior(t)).toBeLessThan(120);
});

test('arrastar com 60 blocos na página continua suave', async ({ app, page }) => {
  await app.abrirProjeto(documento('livre', Array.from({ length: 60 }, (_, i): Bloco => ({ tipo: 'texto', id: `c${i}`, html: `<p>Caixa ${i}</p>`, camada: i + 1, moldura: { x: 5 + (i % 6) * 33, y: 5 + Math.floor(i / 6) * 27, largura: 30, altura: 22, alturaAutomatica: false } }))));
  const de = await centro(app.no('c0')), folha = await caixaDe(page.getByRole('group', { name: 'Página 1, livre', exact: true }));
  await app.segurar(app.no('c0'), { x: de.x + 20, y: de.y + 20 }, 3);
  const tempos = await medir(page, 'pointermove');
  for (let i = 0; i < 80; i++) await page.mouse.move(de.x + 20 + (folha.width - 120) * (i / 80), de.y + 20 + 200 * Math.sin(i / 12) ** 2);
  const t = await tempos();
  await page.mouse.up();
  expect((await app.moldura('c0')).x).toBeGreaterThan(100);
  expect(t.length).toBeGreaterThan(30);
  // Um quadro de 60 por segundo tem 16,7 ms; a espera pelo próximo quadro já entra na medida.
  expect(mediana(t), `por movimento: ${t.map(Math.round).join(' ')}`).toBeLessThan(34);
  expect(pior(t)).toBeLessThan(80);
});

test('a prévia do elemento responde em menos de 50 ms por tecla', async ({ app, page }) => {
  await app.abrir('CriarElemento');
  await page.getByRole('textbox', { name: 'Código HTML' }).click();
  await page.keyboard.press('Control+Home'); await page.keyboard.press('Control+ArrowRight');
  // Mede da tecla até a prévia mudar de verdade.
  await page.evaluate(() => {
    const w = window as unknown as { tempos: number[] }; w.tempos = [];
    let inicio = 0;
    addEventListener('keydown', () => { inicio = performance.now(); }, { capture: true });
    const raiz = [...document.querySelectorAll('section[aria-label="Prévia"] *, [role=region][aria-label="Prévia"] *')].find(e => e.shadowRoot)!.shadowRoot!;
    new MutationObserver(() => { if (inicio) { w.tempos.push(performance.now() - inicio); inicio = 0; } }).observe(raiz, { childList: true, subtree: true, characterData: true, attributes: true });
  });
  await page.getByRole('textbox', { name: 'Nome do elemento' }).focus();
  await page.getByRole('textbox', { name: 'Código HTML' }).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('texto solto no fim', { delay: 40 });
  const t = await page.evaluate(() => (window as unknown as { tempos: number[] }).tempos);
  expect(t.length).toBeGreaterThan(10);
  expect(mediana(t), t.map(Math.round).join(' ')).toBeLessThan(50);
});

for (const tela of ['Projetos', 'Main', 'PaginaLivre', 'Elementos', 'CriarElemento', 'PreviaPDF', 'Configuracoes']) {
  test(`${tela} parada não gasta: sem quadros nem temporizadores`, async ({ app, page }) => {
    // Conta cada quadro pedido, cada temporizador armado e cada volta de intervalo: aparecem mesmo sem mudar a tela.
    await page.addInitScript(() => {
      const w = window as unknown as { contas: Record<string, number> }; w.contas = { quadros: 0, temporizadores: 0, intervalos: 0 };
      const { requestAnimationFrame: raf, setTimeout: st, setInterval: si } = window;
      window.requestAnimationFrame = f => { w.contas.quadros!++; return raf(f); };
      window.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) => { w.contas.temporizadores!++; return st(f, ms, ...a); }) as typeof window.setTimeout;
      window.setInterval = ((f: TimerHandler, ms?: number, ...a: unknown[]) => si(() => { w.contas.intervalos!++; if (typeof f === 'function') f(...a); }, ms)) as typeof window.setInterval;
    });
    await app.abrir(tela);
    await page.waitForLoadState('networkidle');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const contas = () => page.evaluate(() => ({ ...(window as unknown as { contas: Record<string, number> }).contas }));
    // Espera a tela assentar: o que ela faz ao abrir não é repouso.
    let antes = await contas();
    await expect.poll(async () => { const agora = await contas(), igual = JSON.stringify(agora) === JSON.stringify(antes); antes = agora; return igual; }, { intervals: [500], timeout: 10_000 }).toBe(true);
    const trabalho = await gasto(cdp, 'TaskDuration'), estilos = await gasto(cdp, 'RecalcStyleCount');
    // Aqui a espera é a própria medida: um segundo e meio sem ninguém mexer.
    await page.waitForTimeout(1500);
    expect(await contas()).toEqual(antes);
    expect(await gasto(cdp, 'RecalcStyleCount') - estilos, 'estilos refeitos em repouso').toBeLessThanOrEqual(3);
    expect(await gasto(cdp, 'TaskDuration') - trabalho, 'segundos de trabalho em 1,5 s').toBeLessThan(0.05);
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  });
}

test('trabalho longo não deixa a memória crescer: abrir e fechar projetos', async ({ app, page }) => {
  await app.abrir('Projetos');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const ir = async (nome: string) => {
    await page.getByRole('region', { name: 'Todos os projetos' }).getByRole('listitem').filter({ hasText: nome }).getByRole('button').first().click();
    await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue(nome);
    await app.botao('Projetos', app.barra).click();
  };
  const nos = async () => { await cdp.send('HeapProfiler.collectGarbage'); return gasto(cdp, 'Nodes'); };
  for (let i = 0; i < 2; i++) { await ir('Painel do trimestre'); await ir('Relatório de vendas'); }
  const antes = await nos();
  for (let i = 0; i < 5; i++) { await ir('Painel do trimestre'); await ir('Relatório de vendas'); }
  // Dez trocas a mais não podem guardar as folhas antigas.
  // O Chrome às vezes segura uma tela (uns 720 nós), antes ou depois. Um vazamento soma uma tela a cada troca.
  expect((await nos() - antes) / 10, 'nós a mais por troca').toBeLessThan(150);
});
