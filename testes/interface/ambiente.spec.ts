import { expect, test } from './apoio/base';

test.describe('primeiro uso', () => {
  test('com tudo instalado, abre em Projetos', async ({ app, page }) => {
    await app.abrir();
    await expect(page.getByRole('heading', { name: 'Projetos', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Vamos preparar o R' })).toHaveCount(0);
  });

  test('sem R: instala o R, os pacotes e chega ao editor', async ({ app, page }) => {
    await app.abrir(undefined, { 'sem-r': 1 });
    await expect(page.getByRole('heading', { name: 'Vamos preparar o R' })).toBeVisible();
    await expect(page.locator('.rd-etapa').first()).toContainText('Não encontrado neste computador');
    await app.botao('Instalar o R').click();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45');
    await expect(app.botao('Instalando…')).toHaveAttribute('aria-disabled', 'true');
    // Depois do R, os pacotes: a ponte simula que ainda faltam.
    const pacotes = app.botao('Instalar os pacotes'), pronto = page.getByRole('heading', { name: 'Tudo pronto' });
    await expect(pacotes.or(pronto)).toBeVisible();
    if (await pacotes.isVisible()) await pacotes.click();
    await expect(pronto).toBeVisible();
    await expect(page.locator('.rd-etapa--feita')).toHaveCount(3);
    await app.botao('Criar o primeiro documento').click();
    await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Documento sem título');
  });

  test('retoma do passo que faltava: com R e sem pacotes, pede só os pacotes', async ({ app, page }) => {
    await app.abrir(undefined, { 'sem-pacotes': 1 });
    await expect(page.locator('.rd-etapa').first()).toContainText('Instalado');
    await expect(app.botao('Instalar o R')).toHaveCount(0);
    await page.evaluate(() => window.teste.ponte.fingir.falharAoInstalar({ mensagem: 'Sem conexão com a internet.', comando: 'install.packages("knitr")', detalhes: 'cannot open URL' }));
    await app.botao('Instalar os pacotes').click();
    await expect(page.locator('.rd-etapa--falhou')).toContainText('Sem conexão com a internet.');
    await page.getByText('Ver detalhes').click();
    await expect(page.locator('.rd-detalhes pre')).toHaveText(/install\.packages\("knitr"\)\s+cannot open URL/);
    await app.botao('Tentar de novo').click();
    await expect(page.getByRole('heading', { name: 'Tudo pronto' })).toBeVisible();
    await expect(page.locator('.rd-etapa--falhou')).toHaveCount(0);
  });

  test('Já tenho o R aceita o executável escolhido; sem R dá para montar e salvar', async ({ app, page }) => {
    await app.abrir(undefined, { 'sem-r': 1 });
    await app.botao('Continuar sem o R').click();
    await app.botao('Novo documento').click();
    const situacao = app.botao('Abrir configurações', app.barra);
    await expect(situacao).toHaveText('R não encontrado');
    await app.paleta('Texto').click();
    await app.gravado();
    await app.botao('Testar').click();
    await expect(app.aviso).toContainText('Todos os blocos rodaram sem erro');
    await app.paleta('Código R').click();
    await app.botao('Testar').first().click();
    await expect(app.aviso).toContainText('O R não foi encontrado neste computador');
    await situacao.click();
    await app.botao('Refazer a configuração inicial').click();
    await app.botao('Já tenho o R').click();
    await expect(page.locator('.rd-etapa').first()).toContainText('Instalado');
  });
});

test.describe('configurações', () => {
  test('verificar o R, com e sem problema', async ({ app, page }) => {
    await app.abrir('Configuracoes');
    await expect(page.locator('.rd-ajustes__pacote')).toHaveText([/knitr.*1\.50/, /evaluate.*1\.0\.5/, /callr.*3\.7\.6/, /jsonlite.*2\.0\.0/]);
    await app.botao('Verificar de novo').click();
    await expect(app.aviso).toContainText('Tudo instalado e funcionando');
    await page.evaluate(() => window.teste.ponte.fingir.semPacotes(true));
    await app.botao('Verificar de novo').click();
    await expect(app.aviso).toContainText('Faltam pacotes do R');
    await expect(page.locator('.rd-ajustes__ruim')).toHaveCount(4);
    await app.botao('Resolver', app.aviso).click();
    await expect(app.botao('Instalar os pacotes')).toBeVisible();
  });

  test('cada escolha chega ao arquivo de configurações', async ({ app, page }) => {
    await app.abrir('Configuracoes');
    const testar = page.getByRole('switch', { name: 'Testar enquanto escrevo' });
    await testar.focus();
    await page.keyboard.press('Space');
    await expect(testar).toHaveAttribute('aria-checked', 'false');
    await page.getByRole('switch', { name: 'Avisar sobre projetos desconhecidos' }).click();
    await page.getByRole('combobox', { name: 'Espera depois de digitar' }).selectOption('3 segundos');
    await page.getByRole('combobox', { name: 'Tempo limite de cada bloco' }).selectOption('1 minuto');
    // O R sempre responde em português: a opção não tinha efeito.
    await expect(page.getByRole('combobox', { name: 'Mensagens do R' })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Tempo limite de cada bloco' }).getByRole('option')).toHaveText(['10 segundos', '30 segundos', '1 minuto']);
    await app.botao('Escolher a pasta dos projetos').click();
    await expect(page.getByTitle('/home/ana/Documentos/Outra pasta/projetos')).toBeVisible();
    expect(await page.evaluate(() => window.teste.ponte.configuracoes.ler())).toMatchObject({
      execucao: { testarEnquantoEscrevo: false, esperaSegundos: 3, tempoLimitePadrao: 60 }, seguranca: { avisarProjetoDesconhecido: false }, r: { idioma: 'pt_BR' }, pastas: { projetos: '/home/ana/Documentos/Outra pasta/projetos' },
    });
    // O tempo limite escolhido vale para o próximo bloco de código.
    await app.botao(/Relatório de vendas/).click();
    await app.paleta('Código R').click();
    expect(await app.bloco((await app.selecao())[0]!)).toMatchObject({ tempoLimite: 60 });
  });
});
