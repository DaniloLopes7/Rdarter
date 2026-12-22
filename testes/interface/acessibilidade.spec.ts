import type { Locator, Page } from '@playwright/test';
import type { AppDeTeste } from './apoio/base';
import { PAINEL, RELATORIO, expect, test } from './apoio/base';

const TELAS = ['Inicio', 'Projetos', 'Main', 'CorrigirErro', 'PaginaLivre', 'Elementos', 'CriarElemento', 'PreviaPDF', 'Configuracoes'];
const CONTROLES = new Set(['button', 'textbox', 'searchbox', 'combobox', 'slider', 'switch', 'checkbox', 'link', 'dialog', 'alertdialog', 'image', 'progressbar', 'spinbutton', 'region']);

/** Controles sem nome na árvore que o Chrome entrega ao leitor de tela. */
async function semNome(page: Page): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree'), achados: string[] = [];
  for (const n of nodes) {
    if (n.ignored || !CONTROLES.has(String(n.role?.value)) || String(n.name?.value ?? '').trim()) continue;
    const { node } = await cdp.send('DOM.describeNode', { backendNodeId: n.backendDOMNodeId! });
    achados.push(`${n.role!.value}: <${node.localName} ${node.attributes?.join(' ') ?? ''}>`);
  }
  await cdp.detach();
  return achados;
}

/** Anda com Tab pela janela inteira. Devolve as paradas, em ordem, e os defeitos: sem marca de foco ou fora da vista. */
async function andarComTab(page: Page, limite = 160) {
  await page.evaluate(() => {
    const marca = (e: Element) => { const s = getComputedStyle(e); return [s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? `${s.outlineWidth} ${s.outlineColor}` : '', s.boxShadow, parseFloat(s.borderTopWidth) > 0 ? s.borderColor : ''].join('|'); };
    const aoRedor = (e: Element) => { const r = [e]; for (let p = e.parentElement; p && r.length < 5; p = p.parentElement) r.push(p); return r; };
    const w = window as unknown as { parada(): { nome: string; regiao: string; marcado: boolean; visivel: boolean; volta: boolean } | null };
    const vistos = new Set<Element>();
    w.parada = () => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const comFoco = aoRedor(e).map(marca), volta = vistos.has(e);
      vistos.add(e);
      const c = e.getBoundingClientRect(), visivel = c.bottom > 0 && c.right > 0 && c.top < innerHeight && c.left < innerWidth;
      (e as HTMLElement).blur();
      const sem = aoRedor(e).map(marca);
      (e as HTMLElement).focus({ preventScroll: true, focusVisible: true } as FocusOptions);
      return { nome: `${e.tagName.toLowerCase()} “${(e.getAttribute('aria-label') ?? e.getAttribute('title') ?? e.textContent ?? '').trim().slice(0, 40)}”`, regiao: e.closest('[role=region], section[aria-label], aside, main')?.getAttribute('aria-label') ?? '', // Em texto editável, a marca é o cursor que pisca.
        marcado: (e as HTMLElement).isContentEditable || comFoco.join() !== sem.join(), visivel, volta };
    };
    document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex');
  });
  const paradas: { nome: string; regiao: string }[] = [], defeitos: string[] = [];
  for (let i = 0; i < limite; i++) {
    await page.keyboard.press('Tab');
    const p = await page.evaluate(() => (window as unknown as { parada(): { nome: string; regiao: string; marcado: boolean; visivel: boolean; volta: boolean } | null }).parada());
    if (!p || p.volta) return { paradas, defeitos, terminou: true };
    paradas.push(p);
    // No código do elemento o Tab recua a linha; a saída é Esc e depois Tab.
    if (await page.evaluate(() => !!document.activeElement?.closest('.rd-caixa-de-codigo .cm-content'))) await page.keyboard.press('Escape');
    if (!p.marcado) defeitos.push(`sem marca de foco: ${p.nome}`);
    if (!p.visivel) defeitos.push(`foco fora da vista: ${p.nome}`);
  }
  return { paradas, defeitos, terminou: false };
}

for (const tela of TELAS) {
  test(`${tela}: todo controle tem nome`, async ({ app, page }) => {
    await app.abrir(tela);
    expect(await semNome(page)).toEqual([]);
  });
  test(`${tela}: o Tab passa por tudo, em ordem, com o foco à vista`, async ({ app, page }) => {
    await app.abrir(tela);
    const { paradas, defeitos, terminou } = await andarComTab(page);
    expect(terminou, 'o Tab dá a volta, sem ficar preso').toBe(true);
    expect(defeitos).toEqual([]);
    const esperadas = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, input:not([type=file]), select, textarea, a[href]')].filter(e => e.tabIndex >= 0 && !e.matches(':disabled') && e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && !e.closest('[aria-hidden=true], [inert]')).length);
    expect(paradas.length).toBeGreaterThanOrEqual(esperadas);
    // Barra lateral, depois o documento, depois o painel: nunca volta para uma região já deixada.
    const regioes = paradas.map(p => p.regiao).filter((r, i, l) => ['Barra lateral', 'Documento', 'Propriedades'].includes(r) && r !== l[i - 1]);
    expect(regioes).toEqual([...new Set(regioes)]);
  });
}

interface Modal { abrir(app: AppDeTeste): Promise<Locator>; janela(page: Page): Locator }
const MODAIS: Record<string, Modal> = {
  'PDF pronto': { abrir: async app => { await app.abrir('PreviaPDF'); return app.botao('Gerar PDF'); }, janela: p => p.getByRole('dialog', { name: 'PDF pronto' }) },
  'PDF com erro': { abrir: async app => { await app.abrir('Main'); return app.botao('Gerar PDF'); }, janela: p => p.getByRole('dialog', { name: 'O PDF não foi gerado' }) },
  'projeto desconhecido': {
    abrir: async app => { await app.abrir('Projetos'); await app.page.evaluate(p => { window.teste.ponte.fingir.desconhecido(p); window.teste.ponte.fingir.escolherArquivo(p); }, PAINEL); return app.botao('Abrir arquivo'); },
    janela: p => p.getByRole('alertdialog', { name: 'Você confia neste projeto?' }),
  },
  'sair sem salvar': { abrir: async app => { await app.abrir('CriarElemento'); await app.botao('Negrito').click(); return app.botao('Elementos', app.barra); }, janela: p => p.getByRole('alertdialog', { name: 'Sair sem salvar?' }) },
  'passar para o fluxo': { abrir: async app => { await app.abrir('PaginaLivre'); return app.botao('Em fluxo', app.folhas).first(); }, janela: p => p.getByRole('alertdialog', { name: 'Passar para o fluxo?' }) },
};
for (const [nome, m] of Object.entries(MODAIS)) {
  test(`janela ${nome}: foco preso, nomes, Esc fecha e o foco volta`, async ({ app, page }) => {
    const botao = await m.abrir(app), janela = m.janela(page);
    await botao.focus();
    await page.keyboard.press('Enter');
    await expect(janela).toBeVisible();
    await expect(janela).toHaveAttribute('aria-modal', 'true');
    expect(await semNome(page)).toEqual([]);
    const dentro = () => janela.evaluate(j => j.contains(document.activeElement));
    expect(await dentro()).toBe(true);
    const vistos = new Set<string>(), total = await janela.getByRole('button').count();
    for (const tecla of ['Tab', 'Shift+Tab']) for (let i = 0; i < total * 2 + 1; i++) {
      await page.keyboard.press(tecla);
      expect(await dentro(), `${tecla} ${i + 1}`).toBe(true);
      vistos.add(await page.evaluate(() => (document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent)!));
    }
    expect(vistos.size).toBeGreaterThanOrEqual(total);
    await page.keyboard.press('Escape');
    await expect(janela).toHaveCount(0);
    await expect(botao).toBeFocused();
  });
}

test('conflito de versões: Esc não escolhe pela pessoa sem querer', async ({ app, page }) => {
  await app.abrir('Main');
  await page.evaluate(pasta => { const { fingir } = window.teste.ponte; fingir.mudarNoDisco(pasta, { ...fingir.lerDisco(pasta)!, titulo: 'De fora' }); }, RELATORIO);
  const nome = page.getByRole('textbox', { name: 'Nome do projeto' });
  await nome.fill('Daqui'); await nome.press('Enter');
  const pergunta = page.getByRole('alertdialog', { name: 'Qual versão manter?' });
  await expect(pergunta).toBeVisible();
  await page.keyboard.press('Escape');
  // Nenhuma das versões some: a do disco continua no disco e a da janela, na janela.
  expect((await app.disco(RELATORIO))!.titulo).toBe('De fora');
  await expect(nome).toHaveValue('Daqui');
});

test('seletor de cor: Tab dá a volta dentro, e Esc devolve o foco ao botão', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  const botao = app.botao('Escolher cor ou gradiente');
  await botao.focus(); await page.keyboard.press('Enter');
  const janela = page.getByRole('dialog');
  await expect(janela).toBeVisible();
  expect(await semNome(page)).toEqual([]);
  for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); expect(await janela.evaluate(j => j.contains(document.activeElement))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(janela).toHaveCount(0);
  await expect(botao).toBeFocused();
});

test('menu: setas andam em volta, Enter escolhe e Esc devolve o foco', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  const abrir = app.botao('Ações do bloco');
  await abrir.focus(); await page.keyboard.press('Enter');
  const itens = page.getByRole('group', { name: 'Ações do bloco' }).getByRole('button');
  await page.keyboard.press('ArrowUp');
  await expect(itens.last()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(itens.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(itens).toHaveCount(0);
  await expect(abrir).toBeFocused();
  await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  // O primeiro item é Duplicar.
  expect((await app.ordem())[0]).toHaveLength(11);
});

test('o leitor de tela sabe da situação: página, erro, teste e aviso', async ({ app, page }) => {
  await app.abrir('Main');
  await expect(app.painel.getByRole('status').filter({ hasText: '1 erro' }).or(app.botao('1 erro'))).toBeVisible();
  await expect(app.no('b8').getByRole('alert').or(app.no('b8').getByRole('status')).filter({ hasText: "objeto 'media' não encontrado" })).toBeVisible();
  await app.no('b2').click(); await page.keyboard.press('Escape'); await page.keyboard.press('Delete');
  await expect(page.getByRole('status').filter({ hasText: 'Bloco excluído' })).toBeVisible();
});
