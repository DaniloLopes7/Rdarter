import type { Page } from '@playwright/test';
import type { AppDeTeste } from './apoio/base';
import { caixaDe, expect, test } from './apoio/base';

const janela = (page: Page) => page.getByRole('dialog');
const hex = (page: Page) => janela(page).getByRole('textbox', { name: 'Cor em hexadecimal' });
const abrirFundo = (app: AppDeTeste) => app.botao('Escolher cor ou gradiente').click();
const estilo = async (app: AppDeTeste, id: string) => (await app.bloco(id)).estilo ?? {};

test('cor de fundo do texto: hexadecimal, canais e opacidade; valor incompleto não muda', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  await abrirFundo(app);
  await expect(janela(page).getByRole('heading', { name: 'Cor de fundo' })).toBeVisible();
  await hex(page).fill('#102030');
  await expect(app.conteudo('b2')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
  await hex(page).fill('#10');
  expect((await estilo(app, 'b2')).fundo).toBe('#102030');
  await janela(page).getByRole('textbox', { name: 'Verde' }).fill('200');
  await janela(page).getByRole('textbox', { name: 'Azul' }).fill('255');
  expect((await estilo(app, 'b2')).fundo).toBe('#10c8ff');
  // Acima do limite vale o limite.
  await janela(page).getByRole('textbox', { name: 'Verde' }).fill('999');
  await janela(page).getByRole('textbox', { name: 'Opacidade em porcentagem' }).fill('50');
  await expect(app.conteudo('b2')).toHaveCSS('background-color', 'rgba(16, 255, 255, 0.5)');
});

test('fundo escuro troca o texto para manter a leitura; desligado, só avisa', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  await abrirFundo(app);
  await hex(page).fill('#17181a');
  await expect(app.conteudo('b2')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(janela(page).locator('.rd-cor__leitura')).toContainText('Boa leitura');
  await janela(page).getByRole('switch', { name: /Ajustar a cor do texto/ }).click();
  await hex(page).fill('#ffffff');
  await expect(app.conteudo('b2')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(janela(page).locator('.rd-cor__leitura')).toContainText('Contraste 1,0:1');
  await expect(janela(page).locator('.rd-cor__leitura')).toContainText('Difícil de ler');
});

test('cor do texto: sem gradiente, sem trocar o fundo', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b3').click({ position: { x: 5, y: 5 } });
  await app.botao('Escolher cor: Texto').click();
  await expect(janela(page).getByRole('heading', { name: 'Cor do texto' })).toBeVisible();
  await expect(janela(page).getByRole('button', { name: 'Gradiente' })).toHaveCount(0);
  await janela(page).getByRole('button', { name: 'Vermelho', exact: true }).click();
  await expect(app.conteudo('b3')).toHaveCSS('color', 'rgb(179, 35, 43)');
  await expect(app.conteudo('b3')).toHaveCSS('background-color', 'rgb(232, 241, 252)');
});

test('forma em gradiente: barra, posição, ângulo, tipo, inverter, 2 a 8 cores', async ({ app, page }) => {
  await app.abrir('PaginaLivre');
  await app.paleta('Forma').click();
  const [id] = await app.selecao();
  await abrirFundo(app);
  await expect(janela(page).getByRole('heading', { name: 'Cor da forma' })).toBeVisible();
  // Forma não tem texto por cima: sem leitura de contraste.
  await expect(janela(page).locator('.rd-cor__leitura')).toHaveCount(0);
  await janela(page).getByRole('button', { name: 'Gradiente' }).click();
  await janela(page).getByRole('button', { name: 'Brasa' }).click();
  expect((await estilo(app, id!)).fundo).toBe('linear-gradient(135deg, #7f1d2d 0%, #c8472f 100%)');
  await janela(page).getByRole('textbox', { name: 'Ângulo em graus' }).fill('90');
  await janela(page).getByRole('button', { name: 'Inverter o gradiente' }).click();
  expect((await estilo(app, id!)).fundo).toBe('linear-gradient(90deg, #c8472f 0%, #7f1d2d 100%)');

  const barra = janela(page).getByRole('button', { name: 'Adicionar uma cor ao gradiente' }), c = await caixaDe(barra), paradas = janela(page).locator('.rd-cor__parada');
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await expect(paradas).toHaveCount(3);
  await expect(janela(page).getByRole('textbox', { name: 'Posição da cor' })).toHaveValue('50');
  await hex(page).fill('#ffffff');
  expect((await estilo(app, id!)).fundo).toBe('linear-gradient(90deg, #c8472f 0%, #ffffff 50%, #7f1d2d 100%)');
  await barra.focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('Enter');
  await expect(paradas).toHaveCount(8);
  await paradas.last().focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press('Delete');
  await expect(paradas).toHaveCount(2);
  await janela(page).getByRole('button', { name: 'Radial' }).click();
  await janela(page).getByRole('combobox', { name: 'Origem do gradiente' }).selectOption('Canto superior esquerdo');
  expect((await estilo(app, id!)).fundo).toMatch(/^radial-gradient\(.*at top left/);
  await expect(page.locator(`.rd-moldura [data-forma]`).last()).toHaveCSS('background-image', /radial-gradient/);
});

test('contorno da forma e da imagem pintam a borda, e não o fundo', async ({ app, page }) => {
  await app.abrir('PaginaLivre');
  await app.paleta('Forma').click();
  const [forma] = await app.selecao();
  await app.painel.getByRole('combobox', { name: 'Contorno' }).selectOption('Grosso');
  await app.botao('Escolher a cor do contorno').click();
  await expect(janela(page).getByRole('heading', { name: 'Cor do contorno' })).toBeVisible();
  await hex(page).fill('#b3232b');
  await page.keyboard.press('Escape');
  const desenho = page.locator('.rd-moldura [data-forma]').last();
  await expect(desenho).toHaveCSS('border-top-color', 'rgb(179, 35, 43)');
  expect((await estilo(app, forma!)).fundo).toBeUndefined();

  await app.paleta('Imagem').click();
  const [imagem] = await app.selecao();
  await app.botao('Borda', app.painel).click();
  await app.botao('Escolher cor: Cor').click();
  await expect(janela(page).getByRole('heading', { name: 'Cor do contorno' })).toBeVisible();
  await hex(page).fill('#0f6b72');
  await expect(app.conteudo(imagem!)).toHaveCSS('border-top-color', 'rgb(15, 107, 114)');
});

test('arrastar na área e no matiz: um passo cada; Esc cancela o arraste e mantém a janela', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  await abrirFundo(app);
  await hex(page).fill('#1d5f9e');
  const passos = await app.passos(), area = await caixaDe(janela(page).getByRole('slider', { name: 'Saturação e brilho' }));
  await app.arrastar({ x: area.x + 20, y: area.y + 20 }, { x: area.x + area.width - 1, y: area.y + 1 }, 20);
  expect(await app.passos()).toBe(passos + 1);
  await expect(janela(page).getByRole('slider', { name: 'Saturação e brilho' })).toHaveAttribute('aria-valuetext', /Saturação (99|100)%, brilho (99|100)%/);
  const { fundo } = await estilo(app, 'b2');
  await app.segurar({ x: area.x + 50, y: area.y + 50 }, { x: area.x + 90, y: area.y + 90 });
  expect((await estilo(app, 'b2')).fundo).not.toBe(fundo);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect((await estilo(app, 'b2')).fundo).toBe(fundo);
  await expect(janela(page)).toBeVisible();
  expect(await app.passos()).toBe(passos + 1);
});

test('só com o teclado: setas na área, no ângulo e nas paradas', async ({ app, page }) => {
  await app.abrir('CorGradiente');
  const css = async () => (await app.rascunho()).css;
  expect(await css()).toContain('linear-gradient(135deg, #0f4c81 0%, #12757a 100%)');
  await janela(page).getByRole('slider', { name: 'Girar o gradiente' }).focus();
  await page.keyboard.press('Shift+ArrowRight'); await page.keyboard.press('ArrowRight');
  expect(await css()).toContain('linear-gradient(146deg,');
  await janela(page).getByRole('button', { name: /^Cor 1, posição 0%/ }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  expect(await css()).toContain('#0f4c81 10%');
  const area = janela(page).getByRole('slider', { name: 'Saturação e brilho' });
  await area.focus();
  const antes = await area.getAttribute('aria-valuenow');
  await page.keyboard.press('Shift+ArrowLeft');
  expect(Number(await area.getAttribute('aria-valuenow'))).toBe(Number(antes) - 10);
});

test('conta-gotas: a cor capturada entra no bloco, e desistir não muda nada', async ({ app, page }) => {
  // O Chrome de teste não deixa capturar a tela: a classe do navegador é trocada por uma simulada.
  await page.addInitScript(() => {
    let vez = 0;
    window.EyeDropper = class { open() { return vez++ ? Promise.reject(new DOMException('cancelado', 'AbortError')) : Promise.resolve({ sRGBHex: '#2f7d4f' }); } };
  });
  await app.abrir('Main');
  await app.no('b2').click();
  await abrirFundo(app);
  const gota = janela(page).getByRole('button', { name: 'Capturar uma cor da tela' });
  await gota.click();
  await expect(hex(page)).toHaveValue('#2F7D4F');
  await expect(app.conteudo('b2')).toHaveCSS('background-color', 'rgb(47, 125, 79)');
  const antes = await app.projeto();
  await gota.click();
  await expect(janela(page)).toBeVisible();
  expect(await app.projeto()).toEqual(antes);
});

test('cores já usadas aparecem para repetir, e clique fora fecha', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b1').click();
  await abrirFundo(app);
  await hex(page).fill('#abcdef');
  await page.locator('.rd-fundo-de-menu').click({ position: { x: 5, y: 5 } });
  await expect(janela(page)).toHaveCount(0);
  await app.no('b2').click();
  await abrirFundo(app);
  await janela(page).getByRole('group', { name: 'Neste documento' }).getByRole('button', { name: '#abcdef' }).click();
  expect((await estilo(app, 'b2')).fundo).toBe('#abcdef');
});
