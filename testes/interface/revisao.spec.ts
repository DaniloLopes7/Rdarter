import type { Bloco, Moldura, Projeto } from '../../nucleo/tipos';
import type { AppDeTeste } from './apoio/base';
import { RELATORIO, caixaDe, expect, test } from './apoio/base';

/** Defeitos achados na revisão independente. Cada teste repete o caminho da pessoa, do clique ao que ela vê. */
const pagina: Projeto['pagina'] = { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } };
const projeto = (titulo: string, modo: 'fluxo' | 'livre', blocos: Bloco[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo, pagina, secoes: [{ id: 's1', modo, blocos }] });
const moldura = (m: Partial<Moldura>): Moldura => ({ x: 20, y: 20, largura: 80, altura: 40, alturaAutomatica: false, ...m });

const desligarTeste = (app: AppDeTeste) => app.page.getByRole('switch', { name: 'Testar enquanto escrevo' }).click();
/** Abre com o teste automático desligado, que não vai na URL. */
async function abrirDesligado(app: AppDeTeste, p: Projeto) {
  await app.abrir('Configuracoes');
  await desligarTeste(app);
  await app.page.evaluate(q => window.teste.abrirProjeto(q), p);
  await expect(app.page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue(p.titulo);
}

test('fechar a janela com um elemento por salvar pergunta antes', async ({ app, page }) => {
  await app.abrir('CriarElemento');
  await page.getByRole('textbox', { name: /nome/i }).first().fill('Trabalho de uma hora');
  await page.evaluate(() => { const w = window as unknown as { fechou: boolean }; w.fechou = false; void window.teste.ponte.fingir.fechar().then(() => { w.fechou = true; }); });
  const fechou = () => page.evaluate(() => (window as unknown as { fechou: boolean }).fechou);
  const pergunta = page.getByRole('alertdialog');
  await expect(pergunta).toContainText('As alterações em “Trabalho de uma hora” serão perdidas.');
  await pergunta.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(pergunta).toHaveCount(0);
  expect(await fechou()).toBe(false);
  await page.evaluate(() => { void window.teste.ponte.fingir.fechar().then(() => { (window as unknown as { fechou: boolean }).fechou = true; }); });
  await pergunta.getByRole('button', { name: 'Sair sem salvar' }).click();
  await expect.poll(fechou).toBe(true);
});

test('sem o R, excluir o projeto aberto mantém o Desfazer e a pasta', async ({ app, page }) => {
  await app.abrir('Projetos', { 'sem-r': 1 });
  // Sem o R, nenhum projeto tem resultado guardado.
  await page.evaluate(() => { const { projeto } = window.teste.ponte, abrir = projeto.abrir; projeto.abrir = async p => { const r = await abrir(p); if (r.ok && r.valor.situacao === 'aberto') r.valor.aberto.resultados = {}; return r; }; });
  await app.botao('Excluir Relatório de vendas').click();
  await page.waitForTimeout(1500);
  await expect(app.aviso).toContainText('Desfazer');
  expect(await app.disco(RELATORIO)).toBeDefined();
  await app.botao('Desfazer', app.aviso).click();
  await expect(app.botao('Excluir Relatório de vendas')).toBeVisible();
});

test('Backspace em um controle do painel não exclui o bloco', async ({ app, page }) => {
  await app.abrir('Main');
  await app.no('b2').click();
  const antes = await app.ordem(), controle = app.painel.getByRole('slider').first();
  await controle.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Delete');
  expect(await app.ordem()).toEqual(antes);
});

test('teste automático desligado: os blocos seguintes e a prévia dizem que o resultado é antigo', async ({ app, page }) => {
  await abrirDesligado(app, projeto('P', 'fluxo', [{ tipo: 'codigo', id: 'c1', r: 'x <- c(1, 2, 3)' }, { tipo: 'codigo', id: 'c2', r: 'mean(x)' }, { tipo: 'codigo', id: 'c3', r: 'y <- x' }]));
  const nota = (id: string) => app.no(id).locator('.rd-nota');
  await expect(nota('c2')).toHaveText('Ainda não testado. Clique em Testar');
  await expect(app.page.getByText('Sem erros')).toHaveCount(0);
  await app.botao('Testar').click();
  await expect(nota('c2')).toHaveCount(0);
  await expect(app.no('c2')).toContainText('[1] 2');
  await expect(app.page.getByText('Sem erros')).toBeVisible();
  await app.no('c1').click();
  await app.no('c1').locator('.cm-content').click();
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText('x <- c(10, 20, 30)');
  await expect(nota('c1')).toHaveText('Alterado. Clique em Testar');
  await expect(nota('c2')).toHaveText('Resultado antigo. Clique em Testar');
  // Sem saída na tela, não há o que marcar.
  await expect(nota('c3')).toHaveCount(0);
  await app.botao('Prévia', page.getByRole('group', { name: 'Modo' })).click();
  const faixa = page.locator('.rd-faixa', { hasText: 'Falta testar 3 blocos. A prévia pode mostrar resultados antigos.' });
  await faixa.getByRole('button', { name: 'Testar' }).click();
  await expect(faixa).toHaveCount(0);
  await app.botao('Montar', page.getByRole('group', { name: 'Modo' })).click();
  await expect(app.no('c2')).toContainText('[1] 20');
});

test('página livre com o teste desligado: o bloco leva o selo, e o painel a explicação', async ({ app, page }) => {
  await abrirDesligado(app, projeto('L', 'livre', [{ tipo: 'codigo', id: 'c1', r: 'x <- 1', moldura: moldura({}) }, { tipo: 'codigo', id: 'c2', r: 'x', moldura: moldura({ y: 80 }) }]));
  await expect(app.no('c2').locator('.rd-selo')).toHaveText('Falta testar');
  await app.no('c2').click();
  await expect(app.painel.locator('.rd-nota')).toHaveText('Ainda não testado. Clique em Testar');
  await page.keyboard.press('Control+Enter');
  await expect(app.no('c2').locator('.rd-selo')).toHaveCount(0);
});

test('"Usar a do disco" mantém o aviso "Não cabe"', async ({ app, page }) => {
  await app.abrirProjeto(projeto('L', 'livre', [{ tipo: 'texto', id: 't1', html: `<p>${'texto comprido que não cabe na moldura. '.repeat(20)}</p>`, moldura: moldura({ altura: 20 }) }]));
  const selo = app.no('t1').locator('.rd-selo');
  await expect(selo).toHaveText('Não cabe');
  await page.evaluate(() => { const { ponte, estado } = window.teste, { pasta, projeto: p } = estado.documento.getState(); ponte.fingir.mudarNoDisco(pasta!, { ...p!, titulo: 'L do disco' }); });
  const nome = page.getByRole('textbox', { name: 'Nome do projeto' });
  await nome.fill('Outro'); await nome.press('Enter');
  await app.botao('Usar a do disco').click();
  await expect(nome).toHaveValue('L do disco');
  await expect(selo).toHaveText('Não cabe');
});

for (const modo of ['fluxo', 'livre'] as const) {
  test(`imagem em página ${modo}: o menu não oferece "Salvar como elemento"`, async ({ app, page }) => {
    app.errosEsperados.push(/rdarter:/);
    await app.abrirProjeto(projeto('I', modo, [{ tipo: 'imagem', id: 'i1', arquivo: 'imagens/foto.png', ...(modo === 'livre' && { moldura: moldura({}) }) }]));
    await app.no('i1').click({ button: 'right' });
    const menu = page.getByRole('group', { name: 'Ações do bloco' });
    await expect(menu.getByRole('button', { name: /Duplicar/ })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Salvar como elemento' })).toHaveCount(0);
    await expect(app.painel.getByRole('button', { name: 'Salvar como elemento' })).toHaveCount(0);
  });
}

test('tabela em página livre: a linha de baixo vai de ponta a ponta', async ({ app, page }) => {
  await app.abrirProjeto(projeto('T', 'livre', [{ tipo: 'tabela', id: 't1', linhas: [['A', 'B'], ['1', '2']], moldura: moldura({ alturaAutomatica: true }) }]));
  await page.keyboard.press('Escape');
  const c = await caixaDe(app.conteudo('t1')), base = c.y + c.height;
  const imagem = await page.screenshot({ clip: { x: Math.floor(c.x), y: Math.floor(base) - 3, width: Math.floor(c.width), height: 4 } });
  // Um ponto da linha a 2 px de cada ponta. Com o canto arredondado, sobrava só o branco da folha.
  const pontas = await page.evaluate(async b64 => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const tela = document.createElement('canvas'); tela.width = img.width; tela.height = img.height;
    const t = tela.getContext('2d')!; t.drawImage(img, 0, 0);
    return [2, img.width - 4].map(x => { const { data } = t.getImageData(x, 0, 1, img.height); return Math.min(...Array.from(data).filter((_, i) => i % 4 === 0)); });
  }, imagem.toString('base64'));
  for (const tom of pontas) expect(tom).toBeLessThan(245);
});

test('nomes cortados mostram o nome inteiro ao passar o mouse', async ({ app, page }) => {
  await app.abrir('Main');
  await expect(app.barra.getByRole('button', { name: 'Caixa de destaque' })).toHaveAttribute('title', 'Caixa de destaque');
  await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveAttribute('title', 'Relatório de vendas');
  for (const item of await app.painel.getByRole('navigation', { name: 'Estrutura' }).getByRole('button').all()) await expect(item).toHaveAttribute('title', /.+/);
  await app.no('b4').click();
  await expect(app.painel.getByRole('heading', { level: 2 }).first()).toHaveAttribute('title', /.+/);
});
