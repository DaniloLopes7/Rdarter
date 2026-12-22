import type { Locator, Page } from '@playwright/test';
import type { BlocoElemento, Elemento } from '../../nucleo/tipos';
import type { AppDeTeste } from './apoio/base';
import { RELATORIO, caixaDe, expect, test } from './apoio/base';

const previa = (page: Page) => page.getByRole('region', { name: 'Prévia', exact: true });
const cartao = (page: Page, nome: string) => page.getByRole('article', { name: nome, exact: true });
/** Troca todo o conteúdo da aba, digitando como uma colagem. */
async function escreverCodigo(app: AppDeTeste, aba: 'HTML' | 'CSS', texto: string) {
  await app.botao(aba, app.page.getByRole('group', { name: 'Arquivo' })).click();
  await app.page.getByRole('textbox', { name: `Código ${aba}` }).click();
  await app.page.keyboard.press('Control+a');
  await app.page.keyboard.insertText(texto);
}
/** Solta arquivos do computador sobre um ponto da janela. */
async function soltarArquivos(alvo: Locator, arquivos: { nome: string; tipo: string; conteudo: string }[]) {
  await alvo.evaluate((el, lista) => {
    const dataTransfer = new DataTransfer();
    for (const a of lista) dataTransfer.items.add(new File([a.conteudo], a.nome, { type: a.tipo }));
    for (const tipo of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer }));
  }, arquivos);
}

test.describe('biblioteca', () => {
  test('filtros contam, busca ignora acento e sem resultado explica', async ({ app, page }) => {
    await app.abrir('Elementos');
    const filtros = page.getByRole('group', { name: 'Tipo de elemento' });
    await expect(filtros.getByRole('button')).toHaveText([/Todos\s+5/, /HTML e CSS\s+4/, /Código R\s+1/, /Imagens\s+0/]);
    await filtros.getByRole('button', { name: /Código R/ }).click();
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(cartao(page, 'Gráfico de barras')).toBeVisible();
    await filtros.getByRole('button', { name: /Todos/ }).click();
    const busca = page.getByRole('searchbox', { name: 'Buscar elemento' });
    await busca.fill('citacao');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(cartao(page, 'Citação')).toContainText('2 campos');
    await busca.fill('zzz');
    await expect(page.getByText('Nenhum elemento com “zzz”')).toBeVisible();
    await busca.fill('');
    await expect(cartao(page, 'Cartão de indicador')).toContainText('em uso');
    await expect(cartao(page, 'Faixa de abertura')).not.toContainText('em uso');
  });

  test('Inserir leva ao documento, com o elemento selecionado e os campos de exemplo', async ({ app, page }) => {
    await app.abrir('Elementos');
    await cartao(page, 'Citação').getByRole('button', { name: 'Inserir' }).click();
    const [id] = await app.selecao();
    await expect(app.painel.getByRole('heading', { name: 'Citação' })).toBeVisible();
    await app.painel.getByRole('textbox', { name: 'Autor' }).fill('Ana <b>Sousa</b>');
    // Valor de campo é texto: a etiqueta aparece escrita, e não vira negrito.
    await expect(app.no(id!).locator('footer')).toHaveText('Ana <b>Sousa</b>');
    await expect(app.no(id!).locator('footer b')).toHaveCount(0);
    expect(await app.campos(id!)).toMatchObject({ autor: 'Ana <b>Sousa</b>' });
  });

  test('excluir em uso não muda o documento, e Desfazer devolve ao mesmo lugar', async ({ app, page }) => {
    await app.abrir('Elementos');
    const documento = await app.projeto(), antes = (await app.elementos()).map(e => e.nome);
    await cartao(page, 'Cartão de indicador').getByRole('button', { name: 'Excluir elemento' }).click();
    await expect(cartao(page, 'Cartão de indicador')).toHaveCount(0);
    await expect(app.aviso).toContainText('“Cartão de indicador” excluído. O documento manteve as cópias');
    expect(await app.projeto()).toEqual(documento);
    await app.botao(/Relatório de vendas/).click();
    await expect(app.no('b4').locator('.valor')).toHaveText('65');
    await app.botao('Desfazer', app.aviso).click();
    expect((await app.elementos()).map(e => e.nome)).toEqual(antes);
  });

  test('menu do botão direito na barra do editor: insere e exclui', async ({ app, page }) => {
    await app.abrir('Main');
    const item = app.barra.getByRole('button', { name: 'Gráfico de barras' });
    await item.click({ button: 'right' });
    const menu = page.getByRole('group', { name: 'Ações de Gráfico de barras' });
    // Elemento de código não tem HTML para editar.
    await expect(menu.getByRole('button')).toHaveText(['Inserir no documento', 'Excluir elemento']);
    await menu.getByRole('button', { name: 'Inserir no documento' }).click();
    const [id] = await app.selecao();
    expect(await app.codigo(id!)).toBe('barplot(c(3, 5, 2, 6))');
    await expect(app.no(id!).getByRole('img', { name: 'Gráfico gerado pelo código R' })).toBeVisible();
    await item.click({ button: 'right' });
    await menu.getByRole('button', { name: 'Excluir elemento' }).click();
    await expect(item).toHaveCount(0);
    await expect(app.no(id!)).toBeVisible();
  });

  test('salvar um bloco como elemento e usar de novo', async ({ app, page }) => {
    await app.abrir('Main');
    await app.no('b13').click({ button: 'right' });
    await app.botao('Salvar como elemento', page.getByRole('group', { name: 'Ações do bloco' })).click();
    await expect(app.aviso).toContainText('Elemento salvo na barra lateral');
    await app.barra.locator('.rd-item', { hasText: /^Tabela$/ }).click();
    const [id] = await app.selecao();
    expect(id).not.toBe('b13');
    expect(await app.celulas(id!)).toEqual(await app.celulas('b13'));
  });
});

test.describe('importar', () => {
  const PAGINA = '<style>p { color: rgb(1, 2, 3) }</style><p>Olá, {{nome}}</p><script>document.title = "invadido"</script><img src="x" onerror="document.title=\'invadido\'">';

  test('HTML solto na janela entra limpo, aparece no editor e não vaza estilo', async ({ app, page }) => {
    app.errosEsperados.push(/404/);
    await app.abrir('Elementos');
    await soltarArquivos(page.getByRole('button', { name: /Importar assets/ }).last(), [{ nome: 'Recado.html', tipo: 'text/html', conteudo: PAGINA }]);
    await expect(app.aviso).toContainText('“Recado” importado');
    await expect(cartao(page, 'Recado')).toContainText('1 campo');
    await app.botao(/Relatório de vendas/).click();
    const cor = await app.conteudo('b3').locator('p').evaluate(p => getComputedStyle(p).color);
    await app.barra.getByRole('button', { name: 'Recado' }).click();
    const [id] = await app.selecao();
    await app.painel.getByRole('textbox', { name: 'Nome', exact: true }).fill('Bia');
    await expect(app.no(id!).locator('p')).toHaveText('Olá, Bia');
    await expect(app.no(id!).locator('p')).toHaveCSS('color', 'rgb(1, 2, 3)');
    await expect(app.conteudo('b3').locator('p')).toHaveCSS('color', cor);
    await expect(app.no(id!).locator('script, [onerror]')).toHaveCount(0);
    await expect(page).toHaveTitle('RDarter');
  });

  test('HTML, CSS, JSON e imagem chegam inteiros ao processo principal, e o que falhou é dito', async ({ app, page }) => {
    await app.abrir('Main');
    // Quem lê CSS, JSON e imagem é o processo principal (testes/app e testes/interface/app). Aqui vale o que sai da janela e o que ela faz com a resposta.
    await page.evaluate(() => {
      const { ponte } = window.teste;
      ponte.elemento.importar = async arquivos => {
        (window as unknown as { recebidos: unknown }).recebidos = arquivos?.map(a => [a.nome, new TextDecoder().decode(a.dados)]);
        const base = { formato: 'rdarter/elemento', versao: 2, tipo: 'html', exemplo: {}, css: '' } as const;
        return { ok: true, valor: { importados: [{ ...base, campos: [], nome: 'selo', rotulo: 'Selo', html: '<b>Selo</b>' }, { ...base, campos: [], nome: 'nota', rotulo: 'Nota', html: '<i>Nota</i>' }], falhas: [{ arquivo: 'solto.css', motivo: 'falta o HTML' }] } };
      };
    });
    const arquivos = [['Selo.html', 'text/html', '<b>Selo</b>'], ['solto.css', 'text/css', 'b { color: red }'], ['nota.json', 'application/json', '{"a":"ç"}'], ['foto.png', 'image/png', 'PNG']] as const;
    await soltarArquivos(app.folhas, arquivos.map(([nome, tipo, conteudo]) => ({ nome, tipo, conteudo })));
    await expect(app.aviso).toContainText('2 elementos importados. Não deu para ler: solto.css (falta o HTML)');
    expect(await page.evaluate(() => (window as unknown as { recebidos: unknown }).recebidos)).toEqual(arquivos.map(([nome, , conteudo]) => [nome, conteudo]));
    await expect(app.barra.getByRole('button', { name: 'Selo' })).toBeVisible();
    await app.botao('Ver elementos', app.aviso).click();
    await expect(cartao(page, 'Nota')).toBeVisible();
  });

  test('o botão Importar abre a escolha do sistema: pedido sem arquivos', async ({ app, page }) => {
    await app.abrir('Main');
    await page.evaluate(() => {
      const { ponte } = window.teste;
      ponte.elemento.importar = async arquivos => ({ ok: true, valor: { importados: [], falhas: [{ arquivo: arquivos === undefined ? 'escolha do sistema' : 'lista', motivo: 'teste' }] } });
    });
    await app.botao('Importar assets', app.barra).click();
    await expect(app.aviso).toContainText('escolha do sistema');
  });
});

test.describe('criar', () => {
  test('do zero: HTML, CSS, campo, peça pronta, salvar e inserir no documento', async ({ app, page }) => {
    await app.abrir('Main');
    await app.botao('Criar elemento', app.barra).click();
    await page.getByRole('textbox', { name: 'Nome do elemento' }).fill('Selo de mês');
    await escreverCodigo(app, 'HTML', '<div class="selo">\n<b>{{mes}}</b>\n</div>');
    await escreverCodigo(app, 'CSS', '.selo {\n  background: #0f6b72;\n  color: #ffffff;\n  padding: 10px;\n}');
    await expect(previa(page).locator('.selo')).toHaveCSS('background-color', 'rgb(15, 107, 114)');
    await page.getByRole('textbox', { name: /^Mes/ }).fill('Março');
    await expect(previa(page).locator('b')).toHaveText('Março');
    await app.botao('Etiqueta', app.barra).click();
    const { html, css } = await app.rascunho();
    expect(html).toMatch(/<span class="etiqueta">\{\{etiqueta\}\}<\/span>\s*<\/div>$/);
    expect(css).toContain('.etiqueta');
    await app.botao('Salvar e inserir').click();
    const [id] = await app.selecao();
    expect(await app.bloco(id!)).toMatchObject({ tipo: 'elemento', copia: { html, css } });
    await expect(app.no(id!).locator('b')).toHaveText('Março');
    await expect(app.barra.getByRole('button', { name: 'Selo de mês' })).toBeVisible();
  });

  test('um controle muda só a propriedade dele, na primeira regra', async ({ app, page }) => {
    await app.abrir('CriarElemento');
    const { css } = await app.rascunho(), painel = page.getByRole('region', { name: 'Aparência' });
    await app.deslizar(painel.getByRole('slider', { name: 'Recuo' }), 24);
    expect((await app.rascunho()).css).toBe(css.replace('padding: 20px', 'padding: 24px'));
    await expect(previa(page).locator('.indicador')).toHaveCSS('padding-top', '24px');
    await app.botao('Sombra', painel).click();
    await app.botao('Sombra', painel).click();
    expect((await app.rascunho()).css.replace(/\s+/g, ' ')).toBe(css.replace('padding: 20px', 'padding: 24px').replace(/\s+/g, ' '));
    await app.botao('Azul', painel).click();
    await expect(previa(page).locator('.indicador')).toHaveCSS('background-color', 'rgb(232, 241, 252)');
    await expect(previa(page).locator('.valor')).toHaveCSS('font-size', '44px');
  });

  test('CSS pela metade: diz o problema, mantém a prévia e não salva', async ({ app, page }) => {
    await app.abrir('CriarElemento');
    await escreverCodigo(app, 'CSS', '.indicador { background: #123456;');
    await expect(page.getByText('CSS: falta fechar uma chave }')).toBeVisible();
    await expect(previa(page).locator('.indicador')).toHaveCSS('background-color', 'rgb(243, 245, 247)');
    const antes = await app.elementos();
    await app.botao('Salvar elemento').click();
    await expect(app.aviso).toContainText('O elemento não foi salvo');
    expect(await app.elementos()).toEqual(antes);
  });

  test('Tab insere dois espaços; Esc e Tab saem do código', async ({ app, page }) => {
    await app.abrir('CriarElemento');
    const codigo = page.getByRole('textbox', { name: 'Código HTML' });
    await codigo.click();
    await page.keyboard.press('Control+Home'); await page.keyboard.press('Tab');
    expect((await app.rascunho()).html.startsWith('  <section')).toBe(true);
    await page.keyboard.press('Escape'); await page.keyboard.press('Tab');
    await expect(codigo).not.toBeFocused();
    expect((await app.rascunho()).html.startsWith('  <section')).toBe(true);
  });

  test('desfazer, refazer, sair sem salvar e Ctrl+S', async ({ app, page }) => {
    await app.abrir('CriarElemento');
    const nome = page.getByRole('textbox', { name: 'Nome do elemento' });
    await app.botao('Negrito').click();
    await expect(previa(page).locator('.indicador')).toHaveCSS('font-weight', '700');
    await app.botao('Desfazer').click();
    await expect(previa(page).locator('.indicador')).toHaveCSS('font-weight', '400');
    await app.botao('Refazer').click();
    await expect(page.getByText('Não salvo')).toBeVisible();
    await app.botao('Elementos', app.barra).click();
    const pergunta = page.getByRole('alertdialog', { name: 'Sair sem salvar?' });
    await pergunta.getByRole('button', { name: 'Continuar editando' }).click();
    await expect(nome).toHaveValue('Cartão de indicador');
    await page.keyboard.press('Control+s');
    await expect(page.getByText('Salvo', { exact: true })).toBeVisible();
    const salvo = (await app.elementos()).find(e => e.nome === 'cartao-de-indicador') as Extract<Elemento, { tipo: 'html' }>;
    expect(salvo.css).toMatch(/font-weight: bold/);
    await app.botao('Itálico').click();
    await app.botao('Elementos', app.barra).click();
    await pergunta.getByRole('button', { name: 'Sair sem salvar' }).click();
    await expect(page.getByRole('heading', { name: 'Elementos', level: 1 })).toBeVisible();
    expect((await app.elementos()).find(e => e.nome === salvo.nome)).toEqual(salvo);
  });

  test('prévia em meia página encolhe o elemento', async ({ app, page }) => {
    await app.abrir('CriarElemento');
    const inteira = (await caixaDe(previa(page).locator('.indicador'))).width;
    await app.botao('Meia página').click();
    expect((await caixaDe(previa(page).locator('.indicador'))).width).toBeLessThan(inteira * 0.6);
  });
});

test('código com campos pergunta a variável, recusa o que não é nome e insere código comum', async ({ app, page }) => {
  await app.abrir('Main');
  await page.evaluate(() => {
    const { biblioteca } = window.teste.estado;
    biblioteca.setState(s => ({ elementos: [...s.elementos, { formato: 'rdarter/elemento', versao: 2, tipo: 'bloco', nome: 'media', rotulo: 'Média', bloco: { tipo: 'codigo', id: 'x', r: 'mean({{variavel}})' } }] }));
  });
  await app.no('b7').click();
  await app.barra.getByRole('button', { name: 'Média', exact: true }).click();
  const pergunta = page.getByRole('alertdialog', { name: 'Inserir “Média”' }), campo = pergunta.getByRole('textbox');
  await expect(campo).toBeFocused();
  await page.keyboard.type('x); system("ls"');
  await page.keyboard.press('Enter');
  await expect(pergunta.getByRole('alert')).toContainText('Use só letras, números, ponto e sublinhado');
  await expect(campo).toBeFocused();
  await campo.fill('vendas');
  await page.keyboard.press('Enter');
  const [id] = await app.selecao();
  expect(await app.codigo(id!)).toBe('mean(vendas)');
  await expect(app.no(id!).locator('.rd-resultado')).toHaveText('[1] 21.66667');
});

test('cópia diferente da biblioteca: avisa ao abrir, e atualizar guarda os campos', async ({ app, page }) => {
  await app.abrir('Projetos');
  await page.evaluate(async pasta => {
    const { ponte, estado } = window.teste, r = await ponte.elemento.listar();
    if (!r.ok) return;
    const novo = r.valor.find(e => e.nome === 'cartao-de-indicador')!;
    if (novo.tipo === 'html') await ponte.elemento.salvar({ ...novo, css: novo.css.replace('#f3f5f7', '#0f6b72') });
    const lista = await ponte.elemento.listar();
    if (lista.ok) estado.biblioteca.setState({ elementos: lista.valor });
    ponte.fingir.mudarNoDisco(pasta, ponte.fingir.lerDisco(pasta)!);
  }, RELATORIO);
  const linha = (nome: string) => page.getByRole('listitem').filter({ hasText: nome }).getByRole('button').first();
  await linha('Lista de exercícios 3').click();
  await app.botao('Projetos', app.barra).click();
  await linha('Relatório de vendas').click();
  await expect(app.aviso).toContainText('“Cartão de indicador” está diferente na biblioteca');
  const antes = await app.bloco<BlocoElemento>('b4');
  await expect(app.no('b4').locator('.indicador')).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  // Um bloco de cada vez, pelo painel.
  await app.no('b5').click();
  await app.botao('Atualizar com o da biblioteca').click();
  await expect(app.no('b5').locator('.indicador')).toHaveCSS('background-color', 'rgb(15, 107, 114)');
  expect(await app.bloco('b4')).toEqual(antes);
  await expect(app.botao('Atualizar com o da biblioteca')).toHaveCount(0);
  expect(await app.campos('b5')).toMatchObject({ valor: '+75%' });
  await app.botao('Desfazer', app.aviso).click();
  await expect(app.no('b5').locator('.indicador')).toHaveCSS('background-color', 'rgb(243, 245, 247)');
});
