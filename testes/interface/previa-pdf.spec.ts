import type { Page } from '@playwright/test';
import { caixaDe, expect, test } from './apoio/base';

const janela = (page: Page) => page.getByRole('dialog');
const folhaDoPdf = (page: Page, n: number) => page.getByRole('img', { name: new RegExp(`^Página ${n} de`) });
/** A folha tem tinta: nem todos os pontos do canvas são brancos. */
const desenhada = (page: Page, n: number) => folhaDoPdf(page, n).locator('canvas').evaluate((c: HTMLCanvasElement) => {
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  let escuros = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i]! < 128) escuros++;
  return escuros;
});
const pedidas = (page: Page) => page.evaluate(() => window.teste.ponte.fingir.previasPedidas());

test.describe('prévia', () => {
  test('desenha as páginas do PDF, com miniaturas que levam até elas', async ({ app, page }) => {
    await app.abrir('PreviaPDF');
    await expect(folhaDoPdf(page, 1).locator('canvas')).toHaveCount(1);
    expect(await desenhada(page, 1)).toBeGreaterThan(1000);
    const miniaturas = app.barra.locator('.rd-previa__miniatura');
    await expect(miniaturas).toHaveCount(2);
    await miniaturas.nth(1).click();
    await expect(folhaDoPdf(page, 2)).toBeInViewport({ ratio: 0.3 });
    const c = await caixaDe(folhaDoPdf(page, 2));
    expect(c.width / c.height).toBeCloseTo(210 / 297, 2);
  });

  test('zoom: de 15 em 15 pontos, com a folha acompanhando', async ({ app, page }) => {
    await app.abrir('PreviaPDF');
    const antes = (await caixaDe(folhaDoPdf(page, 1))).width;
    await app.botao('Aumentar zoom').click();
    expect((await caixaDe(folhaDoPdf(page, 1))).width / antes).toBeCloseTo(1.15, 2);
    for (let i = 0; i < 12; i++) await app.botao('Diminuir zoom').click();
    expect((await caixaDe(folhaDoPdf(page, 1))).width / antes).toBeCloseTo(0.4, 1);
  });

  test('papel, orientação, margens e rodapé mudam o documento e pedem um PDF novo só', async ({ app, page }) => {
    await app.abrir('PreviaPDF');
    await expect(folhaDoPdf(page, 1).locator('canvas')).toHaveCount(1);
    const painel = page.getByRole('region', { name: 'Página', exact: true }), antes = await pedidas(page);
    await app.botao('A5', painel).click();
    await expect(painel.locator('.rd-medida-da-folha')).toContainText('148 × 210');
    await painel.getByRole('combobox', { name: 'Orientação' }).selectOption('paisagem');
    await expect(painel.locator('.rd-medida-da-folha')).toContainText('210 × 148');
    await app.deslizar(painel.getByRole('slider', { name: 'Margem vertical' }), 10);
    await app.deslizar(painel.getByRole('slider', { name: 'Margem lateral' }), 25);
    await app.botao('Data', painel).click();
    await app.botao('Número', painel).click();
    expect((await app.projeto()).pagina).toEqual({ tamanho: 'A5', orientacao: 'paisagem', margemVertical: 10, margemLateral: 25, rodape: { numero: false, titulo: true, data: true } });
    await expect.poll(() => pedidas(page)).toBeGreaterThan(antes);
    await expect(page.getByText('Atualizando…')).toHaveCount(0);
    // Espera a pessoa parar: dezenas de mudanças seguidas não viram dezenas de PDFs.
    expect(await pedidas(page) - antes).toBeLessThanOrEqual(3);
  });

  test('A4, A5 e A4 com página livre: posições voltam, com até 0,2 mm', async ({ app, page }) => {
    await app.abrir('PaginaLivre');
    const antes = (await app.projeto()).secoes[0]!.blocos;
    await app.botao('Prévia', page.getByRole('group', { name: 'Modo' })).click();
    await app.botao('A5').click();
    await expect(app.aviso).toContainText('As páginas livres foram ajustadas ao novo tamanho');
    expect((await app.moldura('d9')).x).toBeCloseTo(18 * 148 / 210, 0);
    await app.botao('A4').click();
    for (const b of antes) {
      const m = await app.moldura(b.id);
      for (const k of ['x', 'y', 'largura', 'altura'] as const) expect(Math.abs(m[k] - b.moldura![k]), `${b.id}.${k}`).toBeLessThanOrEqual(0.2);
    }
  });

  test('erro no R: faixa vermelha com Corrigir', async ({ app, page }) => {
    await app.abrir('Main');
    await app.botao('Prévia', page.getByRole('group', { name: 'Modo' })).click();
    await expect(page.getByText('1 bloco com erro impede a geração do PDF.')).toBeVisible();
    await app.botao('Corrigir').click();
    expect(await app.selecao()).toEqual(['b8']);
    await expect(app.no('b8')).toBeInViewport();
  });

  test('falha ao montar: diz a causa, e Tentar de novo resolve', async ({ app, page }) => {
    await app.abrir('Main');
    await page.evaluate(() => window.teste.ponte.fingir.falharNoPdf('Falta espaço no disco.'));
    await app.botao('Prévia', page.getByRole('group', { name: 'Modo' })).click();
    await expect(page.getByText('Falta espaço no disco.')).toBeVisible();
    await page.evaluate(() => window.teste.ponte.fingir.falharNoPdf(null));
    await app.botao('Tentar de novo').click();
    await expect(folhaDoPdf(page, 1).locator('canvas')).toHaveCount(1);
    await expect(page.getByText('Falta espaço no disco.')).toHaveCount(0);
  });

  test('exportar .qmd pede o arquivo do projeto aberto', async ({ app }) => {
    await app.abrir('PreviaPDF');
    await app.botao('Exportar .qmd').click();
    await expect(app.aviso).toContainText('“Relatório de vendas.qmd” exportado');
  });
});

test.describe('gerar PDF', () => {
  test('sucesso: quatro etapas em ordem, resultado e volta aos projetos', async ({ app, page }) => {
    // A janela carrega na primeira vez que abre; etapas curtas demais passariam antes dela.
    await app.abrir('PreviaPDF', { etapa: 500 });
    // Anota cada etapa que apareceu na tela: conferir de fora perderia as rápidas.
    await page.evaluate(() => {
      const vistas: string[] = []; (window as unknown as { vistas: string[] }).vistas = vistas;
      new MutationObserver(() => { const t = document.querySelector('[role=dialog] [aria-current=step]')?.textContent; if (t && t !== vistas.at(-1)) vistas.push(t); }).observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true });
    });
    await app.botao('Gerar PDF').click();
    await expect(page.getByRole('dialog', { name: 'Gerando o PDF' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { vistas: string[] }).vistas)).toEqual(['Montar o documento', 'Rodar o código R', 'Aplicar estilos e elementos', 'Gravar o PDF']);
    await expect(janela(page)).toContainText('Relatório de vendas.pdf');
    await expect(janela(page)).toContainText('2 páginas, A4, salvo em Documentos/RDarter');
    await expect(janela(page).locator('.rd-etapa--feita')).toHaveCount(4);
    await janela(page).getByRole('button', { name: 'Voltar aos projetos' }).click();
    await expect(page.getByRole('heading', { name: 'Projetos', level: 1 })).toBeVisible();
    await expect(janela(page)).toHaveCount(0);
  });

  test('Abrir PDF e Mostrar na pasta usam o arquivo gerado', async ({ app, page }) => {
    await app.abrir('GerarPDF');
    await page.evaluate(() => {
      const pedidos: string[] = []; (window as unknown as { pedidos: string[] }).pedidos = pedidos;
      const { pdf } = window.teste.ponte;
      pdf.abrir = async a => { pedidos.push(`abrir ${a}`); return { ok: false, mensagem: 'Nenhum programa abre PDF.' }; };
      pdf.mostrarNaPasta = async a => { pedidos.push(`mostrar ${a}`); return { ok: true, valor: null }; };
    });
    await janela(page).getByRole('button', { name: 'Mostrar na pasta' }).click();
    await janela(page).getByRole('button', { name: 'Abrir PDF' }).click();
    await expect(app.aviso).toContainText('Nenhum programa abre PDF.');
    const arquivo = '/home/ana/Documentos/RDarter/Relatório de vendas.pdf';
    expect(await page.evaluate(() => (window as unknown as { pedidos: string[] }).pedidos)).toEqual([`mostrar ${arquivo}`, `abrir ${arquivo}`]);
  });

  test('erro no R: para na etapa 2, mostra a mensagem e leva ao bloco', async ({ app, page }) => {
    await app.abrir('Main');
    await page.keyboard.press('Control+p');
    await expect(page.getByRole('dialog', { name: 'O PDF não foi gerado' })).toBeVisible();
    await expect(janela(page)).toContainText('Um bloco de R parou com erro. Corrija e gere de novo.');
    await expect(janela(page).locator('.rd-etapa--falhou')).toHaveText("Rodar o código Robjeto 'media' não encontrado (linha 1)");
    await expect(janela(page).locator('.rd-etapa--feita')).toHaveCount(1);
    await janela(page).getByRole('button', { name: 'Corrigir o bloco' }).click();
    await expect(janela(page)).toHaveCount(0);
    expect(await app.selecao()).toEqual(['b8']);
  });

  test('erro que não é do R: detalhes e Tentar de novo', async ({ app, page }) => {
    await app.abrir('PreviaPDF');
    await page.evaluate(() => window.teste.ponte.fingir.falharNoPdf('O Pandoc não terminou.'));
    await app.botao('Gerar PDF').click();
    await expect(janela(page).locator('.rd-etapa--falhou')).toContainText('O Pandoc não terminou.');
    await janela(page).getByText('Ver detalhes').click();
    await expect(janela(page).getByText('pandoc: exit code 64')).toBeVisible();
    await page.evaluate(() => window.teste.ponte.fingir.falharNoPdf(null));
    await janela(page).getByRole('button', { name: 'Tentar de novo' }).click();
    await expect(page.getByRole('dialog', { name: 'PDF pronto' })).toBeVisible();
  });

  for (const como of ['Cancelar', 'Esc']) {
    test(`${como} fecha na hora, e o pedido antigo não reabre a janela`, async ({ app, page }) => {
      await app.abrir('PreviaPDF', { etapa: 150 });
      await app.botao('Gerar PDF').click();
      await expect(janela(page).locator('[aria-current=step]')).toHaveText('Rodar o código R');
      await page.evaluate(() => { const vistos: string[] = []; (window as unknown as { vistos: string[] }).vistos = vistos; window.teste.ponte.pdf.aoAvancar(e => vistos.push(e.tipo)); });
      if (como === 'Esc') await page.keyboard.press('Escape'); else await janela(page).getByRole('button', { name: 'Cancelar' }).click();
      await expect(janela(page)).toHaveCount(0);
      // A ponte confirma o cancelamento, e nenhuma etapa vem depois dele.
      await expect.poll(() => page.evaluate(() => (window as unknown as { vistos: string[] }).vistos.at(-1))).toBe('cancelado');
      await expect(janela(page)).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Tamanho da página' })).toBeVisible();
    });
  }

  test('sem R desde o começo: explica e leva à preparação', async ({ app, page }) => {
    await app.abrir(undefined, { 'sem-r': 1 });
    await app.botao('Continuar sem o R').click();
    await app.botao('Novo documento').click();
    await expect(app.botao('Gerar PDF')).toBeVisible();
    await app.botao('Gerar PDF').click();
    await expect(janela(page)).toContainText('O app precisa do R para gerar o PDF.');
    await janela(page).getByRole('button', { name: 'Preparar o R' }).click();
    await expect(page.getByRole('heading', { name: 'Vamos preparar o R' })).toBeVisible();
  });

  test('o R some com o app aberto: Preparar o R mostra o que falta', async ({ app, page }) => {
    await app.abrir('PreviaPDF');
    await page.evaluate(() => window.teste.ponte.fingir.semR(true));
    await app.botao('Gerar PDF').click();
    await janela(page).getByRole('button', { name: 'Preparar o R' }).click();
    await expect(page.getByRole('heading', { name: 'Vamos preparar o R' })).toBeVisible();
  });
});
