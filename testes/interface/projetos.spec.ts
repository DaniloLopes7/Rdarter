import type { Page } from '@playwright/test';
import type { Projeto } from '../../nucleo/tipos';
import { PAINEL, RELATORIO, expect, test } from './apoio/base';

const linhas = (page: Page) => page.getByRole('region', { name: 'Todos os projetos' }).getByRole('listitem');
const linha = (page: Page, nome: string) => linhas(page).filter({ has: page.getByTitle(nome, { exact: true }) });
const nome = (page: Page) => page.getByRole('textbox', { name: 'Nome do projeto' });
const pergunta = (page: Page) => page.getByRole('alertdialog', { name: 'Você confia neste projeto?' });

test.describe('lista', () => {
  test('mostra a situação do último teste, igual à do editor', async ({ app, page }) => {
    await app.abrir('Projetos');
    await expect(linhas(page)).toHaveCount(4);
    await expect(linha(page, 'Relatório de vendas')).toContainText('1 erro');
    await expect(linha(page, 'Painel do trimestre')).toContainText('Pronto');
    await expect(linha(page, 'Temperaturas da semana')).toContainText('1 página');
    await linha(page, 'Relatório de vendas').getByRole('button').first().click();
    await expect(app.botao('1 erro')).toBeVisible();
    // Corrigido no editor, muda na lista.
    await app.no('b8').click({ button: 'right' });
    await app.botao('Excluir', page.getByRole('group', { name: 'Ações do bloco' })).click();
    await app.botao('Projetos', app.barra).click();
    await expect(linha(page, 'Relatório de vendas')).toContainText('Pronto');
  });

  test('Continuar e Ver prévia abrem o destaque, com miniaturas do documento', async ({ app, page }) => {
    await app.abrir('Projetos');
    const destaque = page.getByRole('region', { name: 'Continuar' });
    await expect(destaque).toContainText('Relatório de vendas');
    await expect(destaque.locator('.rd-destaque__folhas').getByText('Primeiro trimestre')).toBeVisible();
    await destaque.getByRole('button', { name: 'Ver prévia' }).click();
    await expect(page.getByRole('heading', { name: 'Tamanho da página' })).toBeVisible();
    await app.botao('Projetos', app.barra).click();
    await destaque.getByRole('button', { name: 'Continuar' }).click();
    await expect(nome(page)).toHaveValue('Relatório de vendas');
  });

  test('Continuar com 50 blocos abre em menos de 1 segundo', async ({ app, page }) => {
    const p: Projeto = { formato: 'rdarter/projeto', versao: 2, titulo: 'Cinquenta', pagina: { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } }, secoes: [{ id: 's0', modo: 'fluxo', blocos: Array.from({ length: 50 }, (_, i) => i % 3 ? { tipo: 'texto', id: `t${i}`, html: `<p>Texto ${i}</p>` } : { tipo: 'codigo', id: `t${i}`, r: `sum(c(${i}, 1))` }) }] };
    await app.abrirProjeto(p);
    await app.botao('Projetos', app.barra).click();
    const botao = page.getByRole('region', { name: 'Continuar' }).getByRole('button', { name: 'Continuar' });
    await expect(botao).toBeVisible();
    // Mede dentro da janela, do clique ao primeiro quadro em que o último bloco existe.
    const ms = await botao.evaluate(b => new Promise<number>(pronto => {
      const inicio = performance.now();
      new MutationObserver((_, o) => { if (document.getElementById('bloco-t49')) { o.disconnect(); requestAnimationFrame(() => pronto(performance.now() - inicio)); } }).observe(document.body, { childList: true, subtree: true });
      (b as HTMLButtonElement).click();
    }));
    expect(ms).toBeLessThan(1000);
  });

  test('duplicar leva o que ainda não foi gravado e fica logo abaixo', async ({ app, page }) => {
    await app.abrir('Main');
    await nome(page).fill('Relatório novo');
    await app.botao('Projetos', app.barra).click();
    await app.botao('Duplicar Relatório novo').click();
    await expect(app.aviso).toContainText('Cópia criada');
    await expect(linhas(page).nth(0)).toContainText('Relatório novo');
    await expect(linhas(page).nth(1)).toContainText('Relatório novo (cópia)');
    expect((await app.disco('/exemplos/Relatório novo (cópia)'))!.titulo).toBe('Relatório novo (cópia)');
  });

  test('excluir o aberto troca o documento, e Desfazer devolve os dois', async ({ app, page }) => {
    await app.abrir('Projetos');
    await app.botao('Excluir Relatório de vendas').click();
    await expect(linhas(page)).toHaveCount(3);
    await expect(app.barra.getByRole('button', { name: /Painel do trimestre/ })).toBeVisible();
    // Até o prazo passar, nada saiu do disco.
    expect(await app.disco(RELATORIO)).toBeDefined();
    await app.botao('Desfazer', app.aviso).click();
    await expect(linhas(page).nth(0)).toContainText('Relatório de vendas');
    await expect(app.barra.getByRole('button', { name: /Relatório de vendas/ })).toBeVisible();
  });

  test('excluído de verdade quando outra ação encerra o prazo; sem projeto, sobra um em branco', async ({ app, page }) => {
    await app.abrir('Projetos');
    for (const titulo of ['Lista de exercícios 3', 'Temperaturas da semana', 'Painel do trimestre', 'Relatório de vendas']) await app.botao(`Excluir ${titulo}`).click();
    await expect.poll(() => app.disco(PAINEL)).toBeUndefined();
    await expect(linhas(page)).toHaveCount(1);
    await expect(linhas(page)).toContainText('Documento sem título');
  });

  // Aqui o R é simulado e só faz contas simples. O resultado dos modelos é conferido em app/percursos.spec.ts, com o R de verdade.
  const RELATORIO_NOVO = [
    ['elemento', 'texto', 'elemento', 'elemento', 'texto', 'codigo', 'codigo'],
    ['texto', 'texto', 'tabela', 'texto', 'texto', 'codigo', 'elemento', 'texto', 'texto', 'texto', 'texto'],
  ];
  const EXERCICIOS_NOVO = [
    ['texto', 'texto', 'texto', 'codigo', 'texto', 'texto', 'texto', 'texto', 'texto', 'texto'],
    ['texto', 'texto', 'codigo', 'texto', 'texto', 'texto', 'texto'],
    ['texto', 'texto', 'texto', 'codigo', 'texto', 'codigo', 'texto', 'codigo', 'texto', 'codigo', 'texto'],
  ];
  for (const [modelo, tipos] of [['Em branco', [['texto']]], ['Relatório', RELATORIO_NOVO], ['Exercícios', EXERCICIOS_NOVO]] as const) {
    test(`modelo ${modelo}`, async ({ app, page }) => {
      await app.abrir('Projetos');
      await page.getByRole('region', { name: 'Novo documento' }).getByRole('button', { name: new RegExp(`^${modelo}`) }).click();
      await expect(app.folhas.getByRole('heading', { name: 'Página 1' })).toBeVisible();
      expect((await app.projeto()).secoes.map(s => s.blocos.map(b => b.tipo))).toEqual(tipos);
    });
  }

  test('modelo Painel nasce com duas páginas livres', async ({ app, page }) => {
    await app.abrir('Projetos');
    await page.getByRole('region', { name: 'Novo documento' }).getByRole('button', { name: /^Painel/ }).click();
    for (const n of [1, 2]) await expect(page.getByRole('group', { name: `Página ${n}, livre`, exact: true })).toBeVisible();
  });

  test('busca só com mais de 8 projetos', async ({ app, page }) => {
    await app.abrir('Projetos');
    const busca = page.getByRole('searchbox', { name: 'Buscar projeto' });
    await expect(busca).toHaveCount(0);
    for (let i = 0; i < 5; i++) await app.botao('Duplicar Lista de exercícios 3').click();
    await expect(linhas(page)).toHaveCount(9);
    await busca.fill('exercicios');
    await expect(linhas(page)).toHaveCount(6);
    await busca.fill('nada disso');
    await expect(page.getByText('Nenhum projeto com “nada disso”')).toBeVisible();
  });
});

test.describe('projeto desconhecido', () => {
  const preparar = (page: Page) => page.evaluate(p => { window.teste.ponte.fingir.desconhecido(p); window.teste.ponte.fingir.escolherArquivo(p); }, PAINEL);

  test('Cancelar mantém o documento aberto', async ({ app, page }) => {
    await app.abrir('Projetos');
    await preparar(page);
    await app.botao('Abrir arquivo').click();
    await expect(pergunta(page)).toContainText('“Painel do trimestre” tem 3 blocos de código R');
    await pergunta(page).getByRole('button', { name: 'Cancelar' }).click();
    expect((await app.projeto()).titulo).toBe('Relatório de vendas');
  });

  test('Confiar e abrir roda o R', async ({ app, page }) => {
    await app.abrir('Projetos');
    await preparar(page);
    await app.botao('Abrir arquivo').click();
    await pergunta(page).getByRole('button', { name: 'Confiar e abrir' }).click();
    await expect(page.locator('.rd-moldura .rd-grafico')).toHaveCount(1);
    await expect(page.locator('.rd-sem-rodar')).toHaveCount(0);
  });

  test('Abrir sem rodar: nada roda ao editar; só depois de confiar', async ({ app, page }) => {
    await app.abrir('Projetos');
    await preparar(page);
    await page.evaluate(() => {
      const { r } = window.teste.ponte, testar = r.testar; let n = 0;
      r.testar = p => { (window as unknown as { testes: number }).testes = ++n; return testar(p); };
      (window as unknown as { testes: number }).testes = 0;
    });
    const testes = () => page.evaluate(() => (window as unknown as { testes: number }).testes);
    await app.botao('Abrir arquivo').click();
    await pergunta(page).getByRole('button', { name: 'Abrir sem rodar' }).click();
    await expect(page.getByText('Projeto aberto sem rodar o código R.')).toBeVisible();
    await expect(page.locator('.rd-grafico')).toHaveCount(0);
    await page.keyboard.press('Control+p');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await pergunta(page).getByRole('button', { name: 'Cancelar' }).click();
    expect(await testes()).toBe(0);
    await app.botao('Confiar e rodar').click();
    await pergunta(page).getByRole('button', { name: 'Confiar e rodar' }).click();
    await expect(page.locator('.rd-moldura .rd-grafico')).toHaveCount(1);
    expect(await testes()).toBe(1);
    await expect(page.getByText('Projeto aberto sem rodar o código R.')).toHaveCount(0);
  });

  test('arquivo que não é projeto: diz e mantém o atual', async ({ app, page }) => {
    await app.abrir('Projetos');
    await page.evaluate(() => { window.teste.ponte.projeto.escolherArquivo = async () => ({ ok: false, codigo: 'nao-e-projeto', mensagem: 'Este arquivo não é um projeto do RDarter' }); });
    await app.botao('Abrir arquivo').click();
    await expect(app.aviso).toContainText('Este arquivo não é um projeto do RDarter');
    expect((await app.projeto()).titulo).toBe('Relatório de vendas');
  });
});
