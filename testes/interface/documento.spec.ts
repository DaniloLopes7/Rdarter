import type { Page } from '@playwright/test';
import type { AppDeTeste } from './apoio/base';
import { RELATORIO, caixaDe, centro, expect, test } from './apoio/base';

const nome = (page: Page) => page.getByRole('textbox', { name: 'Nome do projeto' });
const desfazer = (page: Page) => page.keyboard.press('Control+z');
/** Clica no fim do texto do bloco e espera o editor abrir. */
async function escreverNoFim(app: AppDeTeste, id: string, texto: string) {
  const { page } = app;
  await app.no(id).click();
  const campo = app.no(id).getByRole('textbox', { name: 'Texto' });
  await campo.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(texto);
}

test.describe('criar e montar', () => {
  test('cria pela tela Projetos, monta com a paleta, grava e reabre igual', async ({ app, page }) => {
    await app.abrir('Projetos');
    await app.botao('Novo documento').click();
    await nome(page).fill('Meu relatório');
    await nome(page).press('Enter');
    // Um título é um texto com outro estilo, e o painel o chama de Texto, como no protótipo.
    for (const [tipo, noPainel] of [['Texto', 'Texto'], ['Código R', 'Código R'], ['Tabela', 'Tabela'], ['Imagem', 'Imagem'], ['Título', 'Texto']] as const) {
      await app.paleta(tipo).click();
      await expect(app.painel.getByRole('heading', { level: 2 }).first()).toHaveText(noPainel);
    }
    const tipos = (await app.projeto()).secoes[0]!.blocos.map(b => b.tipo);
    expect(tipos).toEqual(['texto', 'texto', 'codigo', 'tabela', 'imagem', 'texto']);
    await app.paleta('Quebra').click();
    await expect(app.folhas.getByRole('heading', { name: 'Página 2' })).toBeInViewport();
    await app.gravado();
    const feito = await app.projeto();
    expect(feito.titulo).toBe('Meu relatório');

    // Vai a outro projeto e volta: o que aparece vem do disco.
    await app.botao('Projetos', app.barra).click();
    await page.getByRole('listitem').filter({ hasText: 'Lista de exercícios 3' }).getByRole('button').first().click();
    await expect(nome(page)).toHaveValue('Lista de exercícios 3');
    await app.botao('Projetos', app.barra).click();
    await page.getByRole('listitem').filter({ hasText: 'Meu relatório' }).getByRole('button').first().click();
    await expect(nome(page)).toHaveValue('Meu relatório');
    expect(await app.projeto()).toEqual(feito);
  });

  test('o bloco novo entra depois do selecionado, já selecionado e à vista', async ({ app }) => {
    await app.abrir('Main');
    await app.no('b2').click();
    await app.paleta('Tabela').click();
    const [ordem] = await app.ordem(), novo = ordem![2]!;
    expect(ordem!.slice(0, 4)).toEqual(['b1', 'b2', novo, 'b3']);
    expect(await app.selecao()).toEqual([novo]);

    // No fim de um documento longo, o bloco novo não pode ficar abaixo da dobra.
    await app.folhas.locator('.rd-corpo').evaluate(c => { c.scrollTop = 0; });
    await app.folhas.locator('.rd-adicionar').getByRole('button', { name: 'Código R' }).click();
    const ultimo = (await app.ordem()).at(-1)!.at(-1)!;
    expect((await app.bloco(ultimo)).tipo).toBe('codigo');
    await expect(app.no(ultimo)).toBeInViewport({ ratio: 0.9 });
  });

  for (const tipo of ['Texto', 'Tabela', 'Código R']) {
    test(`a paleta insere ${tipo} pelo teclado`, async ({ app, page }) => {
      await app.abrir('Main');
      await app.no('b1').click();
      await app.paleta(tipo).focus();
      await page.keyboard.press('Enter');
      const [ordem] = await app.ordem();
      expect(ordem).toHaveLength(11);
      expect(await app.selecao()).toEqual([ordem![1]]);
    });
  }
});

test.describe('arrastar', () => {
  test('da paleta para o lugar marcado pela linha', async ({ app, page }) => {
    await app.abrir('Main');
    const alvo = await caixaDe(app.no('b2'));
    await app.segurar(app.paleta('Tabela'), { x: alvo.x + 200, y: alvo.y + 3 });
    await expect(app.no('b2')).toHaveClass(/rd-bloco--soltar-antes/);
    await page.mouse.up();
    const [ordem] = await app.ordem();
    expect(ordem![0]).toBe('b1');
    expect(ordem![2]).toBe('b2');
    expect((await app.bloco(ordem![1]!)).tipo).toBe('tabela');
    await expect(app.folhas.locator('[class*=rd-bloco--soltar]')).toHaveCount(0);
  });

  test('pela alça muda a ordem em um passo só, e desfazer devolve', async ({ app, page }) => {
    await app.abrir('Main');
    const antes = await app.projeto();
    await app.no('b3').click({ position: { x: 5, y: 5 } });
    const alvo = await caixaDe(app.no('b1'));
    await app.arrastar(app.botao('Arrastar para reordenar'), { x: alvo.x + 100, y: alvo.y + 2 });
    expect((await app.ordem())[0]!.slice(0, 3)).toEqual(['b3', 'b1', 'b2']);
    expect(await app.passos()).toBe(1);
    await app.botao('Desfazer').click();
    expect(await app.projeto()).toEqual(antes);
  });

  test('Esc no meio do arraste não muda nada nem cria passo', async ({ app, page }) => {
    await app.abrir('Main');
    const antes = await app.projeto();
    await app.no('b3').click({ position: { x: 5, y: 5 } });
    const alvo = await caixaDe(app.no('b1'));
    await app.segurar(app.botao('Arrastar para reordenar'), { x: alvo.x + 100, y: alvo.y + 2 });
    await expect(app.no('b1')).toHaveClass(/rd-bloco--soltar-antes/);
    await page.keyboard.press('Escape');
    expect(await app.selecao()).toEqual(['b3']);
    // A pessoa solta o botão bem depois do Esc, e o navegador manda um clique para a folha.
    await page.waitForTimeout(200);
    await page.mouse.up();
    expect(await app.projeto()).toEqual(antes);
    expect(await app.passos()).toBe(0);
    expect(await app.selecao()).toEqual(['b3']);
    // O clique seguinte é da pessoa e vale.
    await app.no('b1').click({ position: { x: 5, y: 5 } });
    expect(await app.selecao()).toEqual(['b1']);
  });

  test('para outra página', async ({ app }) => {
    await app.abrir('Main');
    await app.no('b10').click();
    await app.no('b12').scrollIntoViewIfNeeded();
    const alvo = await caixaDe(app.no('b12'));
    await app.arrastar(app.botao('Arrastar para reordenar'), { x: alvo.x + 60, y: alvo.y + alvo.height - 3 });
    const [um, dois] = await app.ordem();
    expect(um).not.toContain('b10');
    expect(dois!.slice(0, 2)).toEqual(['b12', 'b10']);
  });
});

test.describe('texto', () => {
  test('digitar no meio não move o cursor, e chega ao disco', async ({ app, page }) => {
    await app.abrir('Main');
    await escreverNoFim(app, 'b2', '');
    for (let i = 0; i < 'trimestre'.length; i++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('e melhor ', { delay: 15 });
    expect(await app.html('b2')).toBe('<p>Primeiro e melhor trimestre</p>');
    await expect(app.conteudo('b2')).toHaveText('Primeiro e melhor trimestre');
    await app.gravado();
    const { html } = (await app.disco())!.secoes[0]!.blocos[1] as { html: string };
    expect(html).toContain('Primeiro e melhor trimestre');
  });

  test('digitação seguida é um passo; desfazer e refazer pelo teclado', async ({ app, page }) => {
    await app.abrir('Main');
    const antes = await app.html('b2');
    await escreverNoFim(app, 'b2', ' de 2026');
    expect(await app.passos()).toBe(1);
    await desfazer(page);
    expect(await app.html('b2')).toBe(antes);
    await expect(app.conteudo('b2')).toHaveText('Primeiro trimestre');
    await page.keyboard.press('Control+Shift+z');
    await expect(app.conteudo('b2')).toHaveText('Primeiro trimestre de 2026');
  });

  test('negrito em um trecho só, pelo painel e por Ctrl+B', async ({ app, page }) => {
    await app.abrir('Main');
    await escreverNoFim(app, 'b2', '');
    await page.keyboard.press('Control+Shift+ArrowLeft');
    await app.botao('Negrito', app.painel).click();
    expect(await app.html('b2')).toMatch(/^<p>Primeiro <(b|strong)>trimestre<\/\1><\/p>$/);
    await expect(app.botao('Negrito', app.painel)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Control+b');
    expect(await app.html('b2')).toBe('<p>Primeiro trimestre</p>');
  });

  test('sem trecho marcado, o estilo vale para o bloco e aparece na folha', async ({ app }) => {
    await app.abrir('Main');
    await app.no('b2').click();
    await app.botao('Itálico', app.painel).click();
    await app.painel.getByRole('combobox', { name: 'Fonte' }).selectOption('Inter');
    await app.deslizar(app.painel.getByRole('slider', { name: 'Tamanho' }), 24);
    await app.botao(/^Alinhar/, app.painel).click();
    const css = await app.conteudo('b2').locator('p').evaluate(p => { const c = getComputedStyle(p); return [c.fontStyle, c.fontSize, c.textAlign, c.fontFamily.split(',')[0]!.replace(/["']/g, '')]; });
    expect(css).toEqual(['italic', '24px', 'center', 'Inter']);
    expect((await app.bloco('b2')).estilo).toMatchObject({ italico: true, tamanho: 24, alinhamento: 'center', fonte: 'Inter' });
  });

  test('link: recusa endereço perigoso e grava o completo', async ({ app, page }) => {
    await app.abrir('Main');
    await escreverNoFim(app, 'b2', '');
    await page.keyboard.press('Control+Shift+ArrowLeft');
    await app.botao('Link', app.painel).click();
    const campo = app.painel.getByRole('textbox', { name: 'Endereço do link' });
    await campo.fill('javascript:alert(1)');
    await campo.press('Enter');
    await expect(app.painel.getByRole('alert')).toHaveText('Escreva um endereço da web ou um e-mail.');
    await campo.fill('exemplo.com/dados');
    await campo.press('Enter');
    await expect(app.conteudo('b2').locator('a')).toHaveAttribute('href', 'https://exemplo.com/dados');
  });

  test('tema põe recuo de 16 px, e Branco volta a zero', async ({ app }) => {
    await app.abrir('Main');
    await app.no('b2').click();
    await app.botao('Verde', app.painel).click();
    await expect(app.conteudo('b2')).toHaveCSS('padding-left', '16px');
    await expect(app.conteudo('b2')).toHaveCSS('background-color', 'rgb(224, 248, 228)');
    await app.botao('Branco', app.painel).click();
    await expect(app.conteudo('b2')).toHaveCSS('padding-left', '0px');
  });
});

test.describe('tabela', () => {
  test('editar célula, andar com o teclado, incluir e excluir linha e coluna', async ({ app, page }) => {
    await app.abrir('Main');
    await app.no('b13').click();
    const celula = (i: number, j: number) => app.no('b13').getByRole('textbox', { name: `Linha ${i}, coluna ${j}`, exact: true });
    await celula(2, 2).fill('11');
    await celula(2, 2).press('Enter');
    await expect(celula(3, 2)).toBeFocused();
    await page.keyboard.type('22');
    expect(await app.celulas('b13')).toEqual([['Mês', 'Vendas', 'Situação'], ['Janeiro', '11', 'Fechado'], ['Fevereiro', '22', 'Fechado'], ['Março', '35', 'Provisório']]);

    await app.botao('Acrescentar linha').click();
    await expect(celula(5, 1)).toBeFocused();
    await page.keyboard.type('Abril');
    await app.botao('Ações da linha 5').click();
    await app.botao('Mover para cima').click();
    expect((await app.celulas('b13')).map(l => l[0])).toEqual(['Mês', 'Janeiro', 'Fevereiro', 'Abril', 'Março']);

    await celula(1, 3).click();
    await app.botao('Ações da coluna 3').click();
    await app.botao('Excluir coluna').click();
    expect((await app.celulas('b13'))[1]).toEqual(['Janeiro', '11']);
    await desfazer(page);
    expect((await app.celulas('b13'))[1]).toEqual(['Janeiro', '11', 'Fechado']);
  });
});

test.describe('código', () => {
  test('corrigir o erro: some ao editar, testa sozinho e limpa os cinco lugares', async ({ app, page }) => {
    await app.abrir('Main', { demora: 400 });
    const mensagem = "objeto 'media' não encontrado (linha 1)";
    await expect(app.no('b8').locator('.rd-erro-do-r--erro')).toHaveText(mensagem);
    await expect(app.no('b8').locator('.rd-codigo__linha--erro')).toContainText('round(media, 1)');
    await expect(app.painel.locator('.rd-numeros-documento')).toContainText('1erro');
    await expect(app.painel.locator('.rd-estrutura').getByRole('img', { name: 'Com erro' })).toHaveCount(1);

    // O botão do topo leva ao bloco.
    await app.botao('1 erro').click();
    expect(await app.selecao()).toEqual(['b8']);
    await expect(app.no('b8')).toBeInViewport();

    const codigo = app.no('b8').getByRole('textbox', { name: 'Código R' });
    await codigo.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('round(mean(vendas), 1)');
    await expect(app.no('b8').locator('.rd-erro-do-r')).toHaveCount(0);
    await expect(app.no('b8').locator('.rd-nota')).toHaveText('Será testado quando você parar de digitar');
    await expect(app.no('b8').locator('.rd-nota')).toHaveText('Testando…');
    await expect(app.no('b8').locator('.rd-resultado')).toHaveText('[1] 21.7');
    await expect(page.getByText('Sem erros')).toBeVisible();
    expect(await app.codigo('b8')).toBe('round(mean(vendas), 1)');
    await app.botao('Fechar e ver o documento').click();
    await expect(app.painel.locator('.rd-numeros-documento')).toContainText('0erros');
    await expect(app.painel.getByRole('img', { name: 'Com erro' })).toHaveCount(0);
  });

  test('erro na última linha de 30 marca a linha 30', async ({ app, page }) => {
    await app.abrir('Main');
    await app.no('b8').click();
    await app.no('b8').getByRole('textbox', { name: 'Código R' }).click();
    await page.keyboard.press('Control+a');
    await page.keyboard.insertText([...Array.from({ length: 29 }, (_, i) => `x${i} <- ${i}`), 'nada'].join('\n'));
    await page.keyboard.press('Control+Enter');
    await expect(app.no('b8').locator('.rd-erro-do-r--erro')).toHaveText("objeto 'nada' não encontrado (linha 30)");
    await expect(app.no('b8').locator('.cm-line.rd-codigo__linha--erro')).toHaveText('nada');
    await expect(app.no('b8').locator('.cm-gutterElement.rd-codigo__linha--erro')).toHaveText('30');
  });

  test('o resultado de um código que mudou durante o teste é descartado', async ({ app, page }) => {
    await app.abrir('Main', { demora: 250 });
    await app.botao('Testar').click();
    await expect(app.botao('Testando…')).toBeVisible();
    await app.no('b9').click();
    await app.no('b9').getByRole('textbox', { name: 'Código R' }).click();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('sum(vendas)');
    // O teste antigo ainda ia desenhar o barplot deste bloco.
    await expect(app.no('b9').locator('.rd-resultado')).toHaveText('[1] 65');
    await expect(app.no('b9').locator('.rd-grafico')).toHaveCount(0);
  });

  test('sem teste automático, avisa; Ctrl+Enter testa e o aviso conta os erros', async ({ app, page }) => {
    await app.abrir('Configuracoes');
    await page.getByRole('switch', { name: 'Testar enquanto escrevo' }).click();
    await app.botao(/Relatório de vendas/).click();
    await app.no('b7').click();
    await app.no('b7').getByRole('textbox', { name: 'Código R' }).click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\nmax(vendas)');
    await expect(app.no('b7').locator('.rd-nota')).toHaveText('Alterado. Clique em Testar');
    await page.keyboard.press('Control+Enter');
    await expect(app.no('b7').locator('.rd-resultado')).toHaveText('[1] 21.66667\n[1] 35');
    await expect(app.aviso).toContainText('1 bloco com erro');
    await app.botao('Mostrar', app.aviso).click();
    expect(await app.selecao()).toEqual(['b8']);
  });

  test('esconder código e resultado, e não executar', async ({ app }) => {
    await app.abrir('Main');
    await app.no('b7').click();
    await app.botao('Código', app.painel).click();
    await app.botao('Fechar e ver o documento').click();
    await expect(app.no('b7').locator('.rd-codigo')).toHaveCount(0);
    await expect(app.no('b7').locator('.rd-resultado')).toHaveText('[1] 21.66667');
    await app.no('b7').click();
    await app.botao('Resultado', app.painel).click();
    await expect(app.no('b7').locator('.rd-resultado')).toHaveCount(0);
    await app.botao('Executar', app.painel).click();
    expect(await app.bloco('b7')).toMatchObject({ mostrarCodigo: false, mostrarResultado: false, executar: false });
    // `vendas` nascia neste bloco: os que dependem dele passam a falhar.
    await expect(app.no('b9').locator('.rd-erro-do-r')).toContainText("objeto 'vendas' não encontrado");
  });
});

test.describe('organizar', () => {
  test('menu do bloco: duplicar, mover, meia página e excluir com Desfazer', async ({ app, page }) => {
    await app.abrir('Main');
    const inicio = await app.projeto();
    await app.no('b2').click({ button: 'right' });
    const menu = page.getByRole('group', { name: 'Ações do bloco' });
    await expect(menu.getByRole('button')).toHaveText(['Duplicar', 'Salvar como elemento', 'Mover para cima', 'Mover para baixo', 'Usar meia página', 'Excluir']);
    await menu.getByRole('button', { name: 'Duplicar' }).click();
    const copia = (await app.selecao())[0]!;
    expect((await app.ordem())[0]!.slice(0, 4)).toEqual(['b1', 'b2', copia, 'b3']);
    expect(await app.html(copia)).toBe(await app.html('b2'));

    await app.botao('Ações do bloco').click();
    await menu.getByRole('button', { name: 'Usar meia página' }).click();
    const folha = await caixaDe(app.folhas.locator('.rd-papel').first()), bloco = await caixaDe(app.no(copia));
    expect(bloco.width).toBeLessThan(folha.width / 2);

    await app.botao('Ações do bloco').click();
    await menu.getByRole('button', { name: 'Mover para cima' }).click();
    expect((await app.ordem())[0]!.slice(0, 3)).toEqual(['b1', copia, 'b2']);

    await app.botao('Ações do bloco').click();
    await menu.getByRole('button', { name: 'Excluir' }).click();
    await expect(app.no(copia)).toHaveCount(0);
    await expect(app.aviso).toContainText('Bloco excluído');
    await app.botao('Desfazer', app.aviso).click();
    await expect(app.no(copia)).toBeVisible();

    for (let i = 0; i < 3; i++) await desfazer(page);
    expect(await app.projeto()).toEqual(inicio);
  });

  test('só com o teclado: Tab até o bloco, Alt+setas, Ctrl+D e Delete', async ({ app, page }) => {
    await app.abrir('Main');
    await app.botao('Em fluxo', app.folhas).first().focus();
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await expect(app.no('b1')).toBeFocused();
    expect(await app.selecao()).toEqual(['b1']);
    await page.keyboard.press('Alt+ArrowDown');
    expect((await app.ordem())[0]!.slice(0, 2)).toEqual(['b2', 'b1']);
    await page.keyboard.press('Control+d');
    const copia = (await app.selecao())[0]!;
    expect(copia).not.toBe('b1');
    await page.keyboard.press('Delete');
    expect((await app.ordem())[0]).not.toContain(copia);
    await desfazer(page); await desfazer(page); await desfazer(page);
    expect((await app.ordem())[0]!.slice(0, 3)).toEqual(['b1', 'b2', 'b3']);
  });

  test('Enter entra no texto, Esc sai para o bloco e outro Esc tira a seleção', async ({ app, page }) => {
    await app.abrir('Main');
    await app.no('b2').click();
    await page.keyboard.press('Escape');
    await expect(app.no('b2')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(app.no('b2').getByRole('textbox', { name: 'Texto' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(app.no('b2')).toBeFocused();
    expect(await app.selecao()).toEqual(['b2']);
    await page.keyboard.press('Escape');
    expect(await app.selecao()).toEqual([]);
  });

  test('quebra divide a página e juntar reúne; as duas se desfazem', async ({ app, page }) => {
    await app.abrir('Main');
    const antes = await app.projeto();
    await app.no('b3').click({ position: { x: 5, y: 5 } });
    await app.paleta('Quebra').click();
    const [um, dois, tres] = await app.ordem();
    expect([um, dois![0], tres![0]]).toEqual([['b1', 'b2', 'b3'], 'b4', 'b12']);
    await app.botao('Juntar com a página anterior').first().click();
    await expect(app.aviso).toContainText('Páginas reunidas');
    expect(await app.ordem()).toEqual(antes.secoes.map(s => s.blocos.map(b => b.id)));
    await desfazer(page); await desfazer(page);
    expect(await app.projeto()).toEqual(antes);
  });

  test('Estrutura lista os blocos por página e leva até eles', async ({ app }) => {
    await app.abrir('Main');
    const itens = app.painel.locator('.rd-estrutura').getByRole('button');
    await expect(itens).toHaveCount(15);
    await itens.filter({ hasText: 'Próximos passos' }).click();
    expect(await app.selecao()).toEqual(['b15']);
    await expect(app.no('b15')).toBeInViewport();
    await expect(app.painel).toContainText('Bloco 14 de 15');
  });

  test('mudar no disco e aqui pergunta qual versão fica', async ({ app, page }) => {
    await app.abrir('Main');
    await page.evaluate(pasta => { const { fingir } = window.teste.ponte; fingir.mudarNoDisco(pasta, { ...fingir.lerDisco(pasta)!, titulo: 'De fora' }); }, RELATORIO);
    await nome(page).fill('Daqui');
    await nome(page).press('Enter');
    const pergunta = page.getByRole('alertdialog', { name: 'Qual versão manter?' });
    await expect(pergunta).toBeVisible();
    await pergunta.getByRole('button', { name: 'Usar a do disco' }).click();
    await expect(nome(page)).toHaveValue('De fora');
    expect((await app.disco(RELATORIO))!.titulo).toBe('De fora');
  });

  test('falha ao gravar avisa, guarda a mudança e tenta de novo', async ({ app, page }) => {
    await app.abrir('Main');
    await page.evaluate(() => window.teste.ponte.fingir.falharAoSalvar('O disco está cheio.'));
    await nome(page).fill('Título novo');
    await nome(page).press('Enter');
    await expect(app.aviso).toContainText('O disco está cheio.');
    await expect(page.getByText('Não salvo')).toBeVisible();
    await page.evaluate(() => window.teste.ponte.fingir.falharAoSalvar(null));
    await app.botao('Tentar de novo', app.aviso).click();
    await app.gravado();
    expect((await app.disco())!.titulo).toBe('Título novo');
    await expect(page.getByText('Salvo', { exact: true })).toBeVisible();
  });

  test('fechar a janela com mudança pendente grava antes de responder', async ({ app, page }) => {
    await app.abrir('Main');
    await escreverNoFim(app, 'b2', ' final');
    const gravou = await page.evaluate(async () => { await window.teste.ponte.fingir.fechar(); return JSON.stringify(window.teste.ponte.fingir.lerDisco('/exemplos/Relatório de vendas')); });
    expect(gravou).toContain('Primeiro trimestre final');
  });
});

test('imagem: escolher o arquivo grava o caminho e pede a imagem pelo protocolo do app', async ({ app, page }) => {
  // Sem o processo principal, o endereço rdarter: não existe; o app real é que mostra a figura.
  app.errosEsperados.push(/rdarter:/, /ERR_UNKNOWN_URL_SCHEME/);
  await app.abrir('Main');
  await app.no('b2').click();
  await app.paleta('Imagem').click();
  const [id] = await app.selecao(), pedida = page.waitForEvent('requestfailed', r => r.url().startsWith('rdarter:'));
  await app.no(id!).locator('input[type=file]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgo=', 'base64') });
  await expect.poll(async () => (await app.bloco(id!) as { arquivo: string }).arquivo).toBe('imagens/foto.png');
  expect(decodeURIComponent((await pedida).url())).toContain('Relatório de vendas');
  await app.painel.getByRole('textbox', { name: 'Legenda' }).fill('Figura 1');
  await app.deslizar(app.painel.getByRole('slider', { name: 'Largura' }), 50);
  expect(await app.bloco(id!)).toMatchObject({ legenda: 'Figura 1', larguraPorcento: 50 });
  await centro(app.no(id!));
});
