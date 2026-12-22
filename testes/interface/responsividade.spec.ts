import type { Page } from '@playwright/test';
import type { AppDeTeste } from './apoio/base';
import { PAINEL, expect, test } from './apoio/base';
import { defeitosDeMedida } from './apoio/geometria';

const TAMANHOS = [[1024, 640], [1024, 768], [1152, 720], [1280, 640], [1366, 768], [1600, 900], [1920, 1080]] as const;
const TELAS = ['Inicio', 'Projetos', 'Main', 'CorrigirErro', 'PaginaLivre', 'Elementos', 'CriarElemento', 'CorGradiente', 'PreviaPDF', 'GerarPDF', 'Configuracoes'];

/** Passa a janela por todos os tamanhos sem recarregar, como quem puxa a borda. */
async function conferir(page: Page, tamanhos: readonly (readonly [number, number])[] = TAMANHOS) {
  const achados: string[] = [];
  for (const [width, height] of tamanhos) {
    await page.setViewportSize({ width, height });
    // Dois quadros: o primeiro mede, o segundo desenha com a medida nova.
    await page.evaluate(() => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))));
    await expect.poll(async () => { const a = await defeitosDeMedida(page), b = await defeitosDeMedida(page); return a.join() === b.join(); }).toBe(true);
    achados.push(...(await defeitosDeMedida(page)).map(d => `${width}×${height}: ${d}`));
  }
  expect(achados).toEqual([]);
}

for (const tela of TELAS) {
  test(`${tela} de 1024 a 1920 px`, async ({ app, page }) => {
    await app.abrir(tela);
    await conferir(page);
  });
}

/** O que abre por cima das telas. Cada caso deixa a janela aberta. */
const ABERTAS: Record<string, (app: AppDeTeste) => Promise<void>> = {
  'menu do bloco em fluxo': async app => { await app.abrir('Main'); await app.no('b10').click({ button: 'right' }); await expect(app.page.getByRole('group', { name: 'Ações do bloco' })).toBeVisible(); },
  'menu do bloco livre': async app => { await app.abrir('PaginaLivre'); await app.no('d10').click({ button: 'right' }); await expect(app.page.getByRole('group', { name: 'Ações do bloco' })).toBeVisible(); },
  'menu de elemento': async app => { await app.abrir('Main'); await app.barra.getByRole('button', { name: 'Citação' }).click({ button: 'right' }); await expect(app.page.getByRole('group', { name: 'Ações de Citação' })).toBeVisible(); },
  'cor de fundo do bloco': async app => { await app.abrir('Main'); await app.no('b2').click(); await app.botao('Escolher cor ou gradiente').click(); await expect(app.page.getByRole('dialog')).toBeVisible(); },
  'gradiente da forma': async app => { await app.abrir('PaginaLivre'); await app.paleta('Forma').click(); await app.botao('Escolher cor ou gradiente').click(); await app.page.getByRole('dialog').getByRole('button', { name: 'Gradiente' }).click(); },
  'painel de texto': async app => { await app.abrir('Main'); await app.no('b2').click(); },
  'painel de tabela': async app => { await app.abrir('Main'); await app.no('b13').click(); },
  'painel de elemento': async app => { await app.abrir('Main'); await app.no('b4').click(); },
  'painel de várias seleções': async app => { await app.abrir('PaginaLivre'); await app.no('d9').click(); await app.no('d10').click({ modifiers: ['Shift'] }); },
  'aviso de exclusão': async app => { await app.abrir('Main'); await app.no('b2').click(); await app.page.keyboard.press('Escape'); await app.page.keyboard.press('Delete'); await expect(app.aviso).toBeVisible(); await app.aviso.hover(); },
  'pergunta de confiança': async app => {
    await app.abrir('Projetos');
    await app.page.evaluate(p => { window.teste.ponte.fingir.desconhecido(p); window.teste.ponte.fingir.escolherArquivo(p); }, PAINEL);
    await app.botao('Abrir arquivo').click(); await expect(app.page.getByRole('alertdialog')).toBeVisible();
  },
  'projeto aberto sem rodar': async app => { await ABERTAS['pergunta de confiança']!(app); await app.botao('Abrir sem rodar').click(); await expect(app.botao('Confiar e rodar')).toBeVisible(); },
  'sair sem salvar o elemento': async app => { await app.abrir('CriarElemento'); await app.botao('Negrito').click(); await app.botao('Elementos', app.barra).click(); await expect(app.page.getByRole('alertdialog')).toBeVisible(); },
  'PDF com erro': async app => { await app.abrir('Main'); await app.page.keyboard.press('Control+p'); await expect(app.page.getByRole('dialog', { name: 'O PDF não foi gerado' })).toBeVisible(); },
  'faixa de erro na prévia': async app => { await app.abrir('Main'); await app.botao('Prévia', app.page.getByRole('group', { name: 'Modo' })).click(); await expect(app.botao('Corrigir')).toBeVisible(); },
  'falha ao instalar os pacotes': async app => {
    await app.abrir(undefined, { 'sem-pacotes': 1 });
    await app.page.evaluate(() => window.teste.ponte.fingir.falharAoInstalar({ mensagem: 'Sem conexão com a internet.', comando: 'install.packages("knitr")', detalhes: 'cannot open URL '.repeat(30) }));
    await app.botao('Instalar os pacotes').click(); await app.page.getByText('Ver detalhes').click();
  },
};
for (const [nome, abrir] of Object.entries(ABERTAS)) {
  test(`${nome}, de 1024 a 1920 px`, async ({ app, page }) => {
    await page.setViewportSize({ width: 1024, height: 640 });
    await abrir(app);
    await conferir(page);
  });
}

test('menu do bloco de meia página à esquerda, de 1152 a 1920 px', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b9').click({ button: 'right' });
  await conferir(page, TAMANHOS.filter(([l]) => l > 1024));
});
test('menu do bloco de meia página à esquerda, em 1024 px', async ({ app, page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await app.abrir('Main');
  await app.no('b9').click({ button: 'right' });
  await expect(page.getByRole('group', { name: 'Ações do bloco' })).toBeVisible();
  await conferir(page, [[1024, 640]]);
});

test('nome comprido de projeto, na lista e na barra', async ({ app, page }) => {
  await app.abrir('Main');
  const nome = page.getByRole('textbox', { name: 'Nome do projeto' });
  await nome.fill('Relatório anual de vendas e indicadores da região Sul com um nome que não termina');
  await nome.press('Enter');
  await app.gravado();
  await app.botao('Projetos', app.barra).click();
  await expect(page.getByRole('heading', { name: 'Projetos', level: 1 })).toBeVisible();
  await conferir(page);
});
