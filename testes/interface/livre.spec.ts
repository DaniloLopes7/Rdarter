import type { Locator, Page } from '@playwright/test';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import type { AppDeTeste, Ponto } from './apoio/base';
import { caixaDe, centro, expect, test } from './apoio/base';

const PAPEL = { largura: 210, altura: 297 };
const folha = (page: Page, n = 1) => page.getByRole('group', { name: `Página ${n}, livre`, exact: true });
/** Ponto da tela de uma posição da folha, em milímetros. */
async function ponto(page: Page, x: number, y: number, n = 1): Promise<Ponto> {
  const c = await caixaDe(folha(page, n));
  return { x: c.x + x / PAPEL.largura * c.width, y: c.y + y / PAPEL.altura * c.height };
}
const campo = (app: AppDeTeste, nome: string) => app.painel.getByRole('textbox', { name: `${nome}, em milímetros` });
const alca = (page: Page, x: number, y: number): Locator => page.locator(`[data-alca="${x},${y}"]`);
const menu = (page: Page) => page.getByRole('group', { name: 'Ações do bloco' });
async function esperarMedidas(app: AppDeTeste, id: string) { await expect.poll(() => app.alturaNatural(id)).toBeGreaterThan(0); }
/** Página livre só com caixas de texto de 40 × 20 mm. */
const caixas = (...lugares: [number, number][]): Projeto => ({
  formato: 'rdarter/projeto', versao: 2, titulo: 'Caixas', pagina: { tamanho: 'A4', orientacao: 'retrato', margemVertical: 20, margemLateral: 18, rodape: { numero: true, titulo: true, data: false } },
  secoes: [{ id: 's1', modo: 'livre', blocos: lugares.map(([x, y], i): Bloco => ({ tipo: 'texto', id: `c${i + 1}`, html: `<p>Caixa ${i + 1}</p>`, camada: i + 1, moldura: { x, y, largura: 40, altura: 20, alturaAutomatica: false } })) }],
});

test.describe('inserir e mover', () => {
  test('soltar da paleta põe o centro do bloco no ponto', async ({ app, page }) => {
    await app.abrir('PaginaLivre');
    await expect(app.paleta('Forma')).toBeVisible();
    await expect(app.paleta('Quebra')).toHaveCount(0);
    await app.arrastar(app.paleta('Forma'), await ponto(page, 120, 95));
    const [id] = await app.selecao(), m = await app.moldura(id!);
    expect(Math.abs(m.x + m.largura / 2 - 120)).toBeLessThan(1);
    expect(Math.abs(m.y + m.altura / 2 - 95)).toBeLessThan(1);
    // O escudo do bloco, na tela, está na mesma posição do documento.
    const c = await centro(app.no(id!)), esperado = await ponto(page, 120, 95);
    expect(Math.hypot(c.x - esperado.x, c.y - esperado.y)).toBeLessThan(4);
  });

  test('arrastar mostra a posição, encaixa no vizinho com guia e vale um passo', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [100, 100]));
    const de = await centro(app.no('c2')), escala = (await caixaDe(folha(page))).width / PAPEL.largura;
    // Pararia a 1 mm do alinhamento com a caixa 1: o encaixe termina o caminho.
    await app.segurar(app.no('c2'), { x: de.x - 79 * escala, y: de.y + 60 * escala });
    await expect(page.locator('.rd-medida')).toHaveText(/^X 20\s+Y 160(,\d)? mm$/);
    await expect(page.locator('.rd-guia').first()).toBeVisible();
    await page.mouse.up();
    expect((await app.moldura('c2')).x).toBe(20);
    expect(await app.passos()).toBe(1);
    await expect(page.locator('.rd-guia, .rd-medida')).toHaveCount(0);
    await app.botao('Desfazer').click();
    expect(await app.moldura('c2')).toMatchObject({ x: 100, y: 100 });
  });

  test('Ctrl arrasta sem encaixar, Shift anda reto e Alt leva uma cópia', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [100, 100]));
    const escala = (await caixaDe(folha(page))).width / PAPEL.largura;
    let de = await centro(app.no('c2'));
    await app.segurar(app.no('c2'), { x: de.x - 79 * escala, y: de.y });
    await page.keyboard.down('Control');
    await expect.poll(async () => (await app.moldura('c2')).x).toBeCloseTo(21, 0);
    expect((await app.moldura('c2')).x).not.toBe(20);
    await page.mouse.up(); await page.keyboard.up('Control');

    const antes = await app.moldura('c1');
    de = await centro(app.no('c1'));
    await page.keyboard.down('Shift');
    await app.arrastar(app.no('c1'), { x: de.x + 6 * escala, y: de.y + 80 * escala });
    await page.keyboard.up('Shift');
    expect((await app.moldura('c1')).x).toBe(antes.x);
    expect((await app.moldura('c1')).y).toBeGreaterThan(110);

    const original = await app.moldura('c2');
    await page.keyboard.press('Escape');
    de = await centro(app.no('c2'));
    await page.keyboard.down('Alt');
    await app.arrastar(app.no('c2'), { x: de.x + 90 * escala, y: de.y - 70 * escala });
    await page.keyboard.up('Alt');
    expect(await app.moldura('c2')).toEqual(original);
    const ids = (await app.ordem())[0]!;
    expect(ids).toHaveLength(3);
    expect((await app.moldura(ids[2]!)).x).toBeGreaterThan(original.x + 80);
    expect(await app.selecao()).toEqual([ids[2]]);
  });

  test('Esc no meio do arraste devolve o lugar e não cria passo', async ({ app, page }) => {
    await app.abrir('PaginaLivre');
    const antes = await app.projeto(), de = await centro(app.no('d9'));
    await app.segurar(app.no('d9'), { x: de.x - 90, y: de.y - 60 });
    expect(await app.moldura('d9')).not.toEqual(antes.secoes[0]!.blocos.find(b => b.id === 'd9')!.moldura);
    await page.keyboard.press('Escape');
    await page.mouse.move(de.x + 50, de.y + 50);
    await page.mouse.up();
    expect(await app.projeto()).toEqual(antes);
    expect(await app.passos()).toBe(0);
  });

  test('clique tremido, de 2 px, não move', async ({ app, page }) => {
    await app.abrir('PaginaLivre');
    const antes = await app.projeto(), de = await centro(app.no('d10'));
    await page.mouse.move(de.x, de.y); await page.mouse.down(); await page.mouse.move(de.x + 2, de.y); await page.mouse.up();
    expect(await app.selecao()).toEqual(['d10']);
    expect(await app.projeto()).toEqual(antes);
  });

  test('mover, desfazer e refazer 20 vezes não acumula sobra', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.no('c1').click();
    const lugares = [await app.moldura('c1')];
    for (let i = 0; i < 20; i++) {
      // Outra ação no meio separa os passos: setas seguidas contam como uma só.
      await page.keyboard.press(i % 2 ? 'Alt+ArrowRight' : 'Shift+ArrowDown');
      await page.evaluate(() => { const { documento } = window.teste.estado; documento.setState(s => s); });
      await campo(app, 'Largura').press(i % 2 ? 'ArrowUp' : 'ArrowDown');
      await app.no('c1').focus();
      lugares.push(await app.moldura('c1'));
    }
    const fim = await app.projeto(), passos = await app.passos();
    for (let i = 0; i < passos; i++) await page.keyboard.press('Control+z');
    expect(await app.moldura('c1')).toEqual(lugares[0]);
    for (let i = 0; i < passos; i++) await page.keyboard.press('Control+Shift+z');
    expect(await app.projeto()).toEqual(fim);
    for (const m of lugares) for (const n of [m.x, m.y, m.largura, m.altura]) expect(Math.abs(n * 10 - Math.round(n * 10))).toBeLessThan(1e-9);
  });

  test('levar um bloco para outra página livre', async ({ app, page }) => {
    await app.abrirProjeto({ ...caixas([20, 230]), secoes: [...caixas([20, 230]).secoes, { id: 's2', modo: 'livre', blocos: [] }] });
    await app.botao('Diminuir a página').first().click(); await app.botao('Diminuir a página').first().click();
    await folha(page, 2).evaluate(f => f.scrollIntoView({ block: 'end' }));
    await app.arrastar(await centro(app.no('c1')), await ponto(page, 100, 60, 2));
    expect(await app.ordem()).toEqual([[], ['c1']]);
    const m = await app.moldura('c1');
    expect(Math.abs(m.x + 20 - 100)).toBeLessThan(3);
    expect(Math.abs(m.y + 10 - 60)).toBeLessThan(3);
  });
});

test.describe('alças', () => {
  test('puxar o lado direito muda só a largura; o canto muda os dois', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.no('c1').click();
    await expect(page.locator('[data-alca]')).toHaveCount(8);
    const escala = (await caixaDe(folha(page))).width / PAPEL.largura;
    let de = await centro(alca(page, 1, 0));
    await app.arrastar(alca(page, 1, 0), { x: de.x + 33 * escala, y: de.y });
    let m = await app.moldura('c1');
    expect(m).toMatchObject({ x: 20, y: 40, altura: 20 });
    expect(Math.abs(m.largura - 73)).toBeLessThan(1);
    de = await centro(alca(page, -1, -1));
    await app.arrastar(alca(page, -1, -1), { x: de.x + 7 * escala, y: de.y + 5 * escala });
    m = await app.moldura('c1');
    // O canto oposto não sai do lugar.
    expect(m.y + m.altura).toBeCloseTo(60, 1);
    expect(m.x).toBeGreaterThan(24);
    expect(await app.passos()).toBe(2);
  });

  test('Shift no canto mantém a proporção', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.no('c1').click();
    const de = await centro(alca(page, 1, 1));
    await page.keyboard.down('Shift');
    await app.arrastar(alca(page, 1, 1), { x: de.x + 100, y: de.y + 10 });
    await page.keyboard.up('Shift');
    const m = await app.moldura('c1');
    expect(m.largura).toBeGreaterThan(50);
    expect(m.largura / m.altura).toBeCloseTo(2, 1);
  });

  test('linha tem só duas alças, e bloco travado nenhuma', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.paleta('Forma').click();
    await app.botao('Linha', app.painel).click();
    await expect(page.locator('[data-alca]')).toHaveCount(2);
    await app.no('c1').click();
    await app.botao('Travar', app.painel).click();
    await expect(page.locator('[data-alca]')).toHaveCount(0);
    const antes = await app.moldura('c1'), de = await centro(app.no('c1'));
    await app.arrastar(app.no('c1'), { x: de.x + 90, y: de.y + 90 });
    expect(await app.moldura('c1')).toEqual(antes);
  });
});

test.describe('seleção e grupos', () => {
  test('laço, agrupar, clique no grupo, desagrupar e alinhar', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [80, 55], [140, 70], [20, 200]));
    await app.arrastar(await ponto(page, 5, 30), await ponto(page, 190, 100));
    expect(await app.selecao()).toEqual(['c1', 'c2', 'c3']);
    await expect(app.painel.getByRole('heading', { name: '3 blocos selecionados' })).toBeVisible();
    await app.botao('Alinhar ao topo').click();
    for (const id of ['c1', 'c2', 'c3']) expect((await app.moldura(id)).y).toBe(40);
    await app.botao('Agrupar', app.painel).click();
    await page.keyboard.press('Escape');
    await app.no('c2').click();
    expect(new Set(await app.selecao())).toEqual(new Set(['c1', 'c2', 'c3']));
    await app.no('c4').click({ modifiers: ['Shift'] });
    expect(await app.selecao()).toHaveLength(4);
    await app.no('c4').click({ modifiers: ['Shift'] });
    expect(await app.selecao()).toHaveLength(3);
    await app.no('c1').focus();
    await page.keyboard.press('Control+Shift+g');
    await page.keyboard.press('Escape');
    await app.no('c2').click();
    expect(await app.selecao()).toEqual(['c2']);
  });

  test('distribuir deixa vãos iguais', async ({ app, page }) => {
    await app.abrirProjeto(caixas([10, 40], [55, 40], [150, 40]));
    await app.no('c1').click();
    await page.keyboard.press('Control+a');
    await app.botao('Distribuir na horizontal').click();
    expect((await app.moldura('c2')).x).toBe(80);
  });

  test('duplo clique pega um bloco do grupo e abre a edição do texto', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [100, 40]));
    await app.no('c1').click();
    await page.keyboard.press('Control+a'); await page.keyboard.press('Control+g');
    await app.no('c1').dblclick();
    expect(await app.selecao()).toEqual(['c1']);
    const texto = page.locator('[data-em-edicao]').getByRole('textbox', { name: 'Texto' });
    await expect(texto).toBeFocused();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' editada');
    await page.keyboard.press('Escape');
    expect(await app.html('c1')).toBe('<p>Caixa 1 editada</p>');
    await expect(texto).toHaveCount(0);
  });
});

test.describe('teclado', () => {
  test('Tab passa pelos blocos; setas andam 1, 10 e 0,1 mm em um passo', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [100, 100]));
    await folha(page).focus();
    await page.keyboard.press('Tab');
    expect(await app.selecao()).toEqual(['c1']);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown'); await page.keyboard.press('Alt+ArrowLeft');
    expect(await app.moldura('c1')).toMatchObject({ x: 20.9, y: 50 });
    expect(await app.passos()).toBe(1);
    await page.keyboard.press('Tab');
    expect(await app.selecao()).toEqual(['c2']);
  });

  test('Enter edita, Ctrl+D duplica a 5 mm, Ctrl+X e Ctrl+V levam, Delete exclui e ] sobe a camada', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40], [30, 45]));
    await app.no('c1').focus();
    await page.keyboard.press('Control+d');
    const copia = (await app.selecao())[0]!;
    expect(await app.moldura(copia)).toMatchObject({ x: 25, y: 45 });
    await page.keyboard.press('Delete');
    expect(await app.ordem()).toEqual([['c1', 'c2']]);
    await app.no('c1').focus();
    await page.keyboard.press(']');
    expect((await app.bloco('c1')).camada!).toBeGreaterThan((await app.bloco('c2')).camada!);
    await page.keyboard.press('[');
    expect((await app.bloco('c1')).camada!).toBeLessThan((await app.bloco('c2')).camada!);
    await page.keyboard.press('Control+x');
    expect(await app.ordem()).toEqual([['c2']]);
    await page.keyboard.press('Control+v');
    const colado = (await app.selecao())[0]!;
    expect(await app.html(colado)).toBe('<p>Caixa 1</p>');
    await app.no(colado).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-em-edicao]').getByRole('textbox')).toBeFocused();
  });

  test('X, Y, L e A no painel: vírgula, setas e Shift', async ({ app }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.no('c1').click();
    await campo(app, 'Distância da esquerda').fill('33,5');
    await campo(app, 'Distância do topo').press('Shift+ArrowDown');
    await campo(app, 'Largura').press('ArrowUp');
    await campo(app, 'Altura').fill('2');
    expect(await app.moldura('c1')).toMatchObject({ x: 33.5, y: 30, largura: 41, altura: 5 });
    await expect(campo(app, 'Distância da esquerda')).toHaveValue('33,5');
  });
});

test.describe('quando não cabe', () => {
  const alto = (): Projeto => { const p = caixas([20, 40]), b = p.secoes[0]!.blocos[0]!; return { ...p, secoes: [{ ...p.secoes[0]!, blocos: [{ ...b, html: '<p>Uma linha de texto que se repete para passar da altura. Outra linha que também ocupa lugar na moldura.</p>', moldura: { ...b.moldura!, altura: 18 } } as Bloco] }] }; };

  test('texto que cresce avisa em todos os lugares, antes de gerar', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await expect(page.locator('.rd-selo')).toHaveCount(0);
    await app.no('c1').dblclick();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' com um texto que cresce e passa da altura da moldura, linha depois de linha, sem parar');
    await page.keyboard.press('Escape');
    await expect(app.no('c1').getByText('Não cabe')).toBeVisible();
    await expect(app.botao('1 aviso')).toBeVisible();
    await expect(app.painel.getByRole('heading', { name: 'O conteúdo não cabe na moldura' })).toBeVisible();
    await app.botao('Fechar e ver o documento').click();
    await expect(app.painel.getByRole('img', { name: 'Com aviso' })).toBeVisible();
    await app.botao('Prévia', page.getByRole('group', { name: 'Modo' })).click();
    await expect(page.getByText('Na página 1, um bloco não cabe na moldura e vai sair cortado.')).toBeVisible();
    await app.botao('Ver o bloco').click();
    expect(await app.selecao()).toEqual(['c1']);
    await page.keyboard.press('Control+p');
    const janela = page.getByRole('dialog');
    await expect(janela.getByText('Um ou mais blocos passaram da moldura e saíram cortados.')).toBeVisible();
    await janela.getByRole('button', { name: 'Ver', exact: true }).click();
    await expect(janela).toHaveCount(0);
    expect(await app.selecao()).toEqual(['c1']);
  });

  test('Aumentar a moldura resolve', async ({ app, page }) => {
    await app.abrirProjeto(alto());
    await app.botao('1 aviso').click();
    await app.botao('Aumentar a moldura').click();
    await expect(page.getByText('Sem erros')).toBeVisible();
    expect((await app.moldura('c1')).altura).toBeGreaterThanOrEqual((await app.alturaNatural('c1'))! - 0.4);
  });

  test('Reduzir o conteúdo mostra a escala, e Voltar a 100% a tira', async ({ app, page }) => {
    await app.abrirProjeto(alto());
    await app.botao('1 aviso').click();
    await app.botao('Reduzir o conteúdo').click();
    await expect(page.getByText('Sem erros')).toBeVisible();
    const { escala, moldura } = await app.bloco('c1');
    expect(escala).toBeGreaterThanOrEqual(0.5);
    expect(escala).toBeLessThan(1);
    expect(moldura!.altura).toBe(18);
    await expect(app.painel).toContainText(`Conteúdo reduzido a ${Math.round(escala! * 100)}%`);
    await app.botao('Voltar a 100%').click();
    await expect(app.botao('1 aviso')).toBeVisible();
  });

  test('Levar para página em fluxo cria a página e tira a moldura', async ({ app }) => {
    await app.abrirProjeto(alto());
    await app.botao('1 aviso').click();
    await app.botao('Levar para página em fluxo').click();
    const { secoes } = await app.projeto();
    expect(secoes.map(s => [s.modo, s.blocos.length])).toEqual([['livre', 0], ['fluxo', 1]]);
    expect(secoes[1]!.blocos[0]!.moldura).toBeUndefined();
  });

  test('fora da página: marca o bloco, e Trazer para dentro resolve', async ({ app, page }) => {
    await app.abrirProjeto(caixas([190, 270]));
    await expect(app.no('c1').getByText('Fora da página')).toBeVisible();
    await app.no('c1').focus();
    await app.botao('Trazer para dentro').click();
    await expect(page.locator('.rd-selo')).toHaveCount(0);
    const m = await app.moldura('c1');
    expect(m.x + m.largura).toBeLessThanOrEqual(210);
    expect(m.y + m.altura).toBeLessThanOrEqual(277);
  });
});

test.describe('modo da página', () => {
  test('em fluxo, livre e desfazer: documento idêntico e nada sai do lugar', async ({ app, page }) => {
    await app.abrir('Main');
    const antes = await app.projeto(), topo = await caixaDe(app.no('b4')), largo = await caixaDe(app.folhas.locator('.rd-papel').first());
    await app.botao('Livre', app.folhas).first().click();
    await expect(app.aviso).toContainText(/Página livre\. Nada saiu do lugar|O conteúdo ocupou/);
    const { secoes } = await app.projeto(), b4 = secoes[0]!.blocos.find(b => b.id === 'b4')!.moldura!;
    expect(secoes[0]!.modo).toBe('livre');
    // b4 é a metade esquerda: começa na margem e ocupa menos de meia folha.
    expect(b4.x).toBeCloseTo(18, 0);
    expect(b4.largura / PAPEL.largura).toBeCloseTo(topo.width / largo.width, 1);
    expect(secoes.flatMap(s => s.blocos).map(b => b.id)).toEqual(antes.secoes.flatMap(s => s.blocos).map(b => b.id));
    await page.keyboard.press('Control+z');
    expect(await app.projeto()).toEqual(antes);
  });

  test('livre para fluxo pergunta por causa das formas e mantém a ordem dos códigos', async ({ app, page }) => {
    const p = caixas([20, 40]);
    // O segundo código a rodar fica em cima na folha.
    p.secoes[0]!.blocos = [
      { tipo: 'codigo', id: 'k1', r: 'x <- c(1, 2)', moldura: { x: 20, y: 150, largura: 80, altura: 30, alturaAutomatica: true } },
      { tipo: 'codigo', id: 'k2', r: 'sum(x)', moldura: { x: 20, y: 40, largura: 80, altura: 30, alturaAutomatica: true } },
      { tipo: 'forma', id: 'f1', forma: 'retangulo', moldura: { x: 10, y: 10, largura: 30, altura: 20, alturaAutomatica: false } },
    ];
    await app.abrirProjeto(p);
    const antes = await app.projeto();
    await app.botao('Em fluxo', app.folhas).click();
    const pergunta = page.getByRole('alertdialog', { name: 'Passar para o fluxo?' });
    await expect(pergunta).toContainText('A forma desta página será removida');
    await pergunta.getByRole('button', { name: 'Manter livre' }).click();
    expect(await app.projeto()).toEqual(antes);
    await app.botao('Em fluxo', app.folhas).click();
    await pergunta.getByRole('button', { name: 'Passar para o fluxo' }).click();
    expect(await app.ordem()).toEqual([['k1', 'k2']]);
    await expect(app.no('k2').locator('.rd-resultado')).toHaveText('[1] 3');
    await app.botao('Desfazer', app.aviso).click();
    expect(await app.projeto()).toEqual(antes);
  });

  test('grade encaixa de 5 em 5 mm, rodapé e tamanho valem só para a página', async ({ app, page }) => {
    await app.abrirProjeto(caixas([20, 40]));
    await app.botao(/Mostrar a grade/).click();
    await expect(page.locator('.rd-livre__grade')).toBeVisible();
    const de = await centro(app.no('c1')), escala = (await caixaDe(folha(page))).width / PAPEL.largura;
    await app.arrastar(app.no('c1'), { x: de.x + 41.4 * escala, y: de.y + 63.2 * escala });
    const m = await app.moldura('c1');
    expect([m.x % 5, m.y % 5]).toEqual([0, 0]);
    await expect(page.locator('.rd-livre__rodape')).toContainText('Página 1 de 1');
    await app.botao('Rodapé nesta página').click();
    await expect(page.locator('.rd-livre__rodape')).toHaveCount(0);
    expect((await app.projeto()).secoes[0]!.rodape).toBe(false);
    const antes = (await caixaDe(folha(page))).width;
    await app.botao('Aumentar a página').click();
    expect((await caixaDe(folha(page))).width / antes).toBeCloseTo(1.25, 2);
    expect(await app.moldura('c1')).toEqual(m);
  });

  test('ordem de execução: Rodar depois muda o resultado, e não o lugar', async ({ app, page }) => {
    const p = caixas([20, 40]);
    p.secoes[0]!.blocos = ['x <- 1', 'x <- 2', 'x'].map((r, i): Bloco => ({ tipo: 'codigo', id: `k${i + 1}`, r, moldura: { x: 20, y: 30 + 50 * i, largura: 80, altura: 30, alturaAutomatica: true } }));
    await app.abrirProjeto(p);
    await expect(app.conteudo('k3').locator('.rd-resultado')).toHaveText('[1] 2');
    await app.no('k1').click();
    await expect(app.painel).toContainText('Roda em 1º lugar');
    const lugar = await app.moldura('k1');
    await app.no('k1').click({ button: 'right' });
    await menu(page).getByRole('button', { name: 'Rodar depois' }).click();
    await expect(app.painel).toContainText('Roda em 2º lugar');
    await expect(app.conteudo('k3').locator('.rd-resultado')).toHaveText('[1] 1');
    expect(await app.moldura('k1')).toEqual(lugar);
  });
});

test('forma: tipo, contorno, cantos, opacidade e preenchimento aparecem na folha', async ({ app, page }) => {
  await app.abrirProjeto(caixas());
  await app.paleta('Forma').click();
  const [id] = await app.selecao(), desenho = page.locator('.rd-moldura [data-forma]');
  await app.painel.getByRole('combobox', { name: 'Contorno' }).selectOption('Médio');
  await expect(desenho).toHaveCSS('border-top-width', '2px');
  await app.deslizar(app.painel.getByRole('slider', { name: 'Cantos' }), 20);
  await expect(desenho).toHaveCSS('border-top-left-radius', '20px');
  await app.deslizar(app.painel.getByRole('slider', { name: 'Opacidade' }), 50);
  await expect(page.locator('.rd-moldura')).toHaveCSS('opacity', '0.5');
  await app.botao('Preencher', app.painel).click();
  await expect(desenho).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await app.botao('Oval', app.painel).click();
  await expect(desenho).toHaveAttribute('data-forma', 'oval');
  expect(await app.bloco(id!)).toMatchObject({ forma: 'oval', opacidade: 50, estilo: { borda: 2, fundo: 'transparent' } });
});

test('forma em página em fluxo não entra: oferece criar a página livre', async ({ app, page }) => {
  await app.abrir('PaginaLivre');
  await folha(page).scrollIntoViewIfNeeded();
  await app.folhas.locator('.rd-corpo').evaluate(c => { c.scrollTop = c.scrollHeight; });
  const alvo = await caixaDe(app.folhas.locator('.rd-papel')), antes = await app.projeto();
  await app.arrastar(app.paleta('Forma'), { x: alvo.x + 200, y: Math.max(alvo.y, 120) + 60 });
  await expect(app.aviso).toContainText('Formas só existem em páginas livres');
  expect(await app.projeto()).toEqual(antes);
  await app.botao('Criar página livre', app.aviso).click();
  expect((await app.projeto()).secoes.map(s => s.modo)).toEqual(['livre', 'fluxo', 'livre']);
});

test('o tamanho verdadeiro na folha é o do documento: 18 × 113 mm', async ({ app, page }) => {
  await app.abrir('PaginaLivre');
  await esperarMedidas(app, 'd9');
  // Dentro da folha sem escala, 1 mm são 96/25,4 px.
  const lugar = await page.locator('#conteudo-d9').evaluate(el => { const m = el.closest<HTMLElement>('.rd-moldura')!; return [m.offsetLeft, m.offsetTop, m.offsetWidth, m.offsetHeight].map(n => n * 25.4 / 96); });
  for (const [i, mm] of [18, 113, 112, 78].entries()) expect(Math.abs(lugar[i]! - mm)).toBeLessThan(0.3);
  const c = await caixaDe(app.no('d9')), f = await caixaDe(folha(page)), escala = PAPEL.largura / f.width;
  expect(Math.abs((c.x - f.x) * escala - 18)).toBeLessThan(0.5);
  expect(Math.abs((c.y - f.y) * escala - 113)).toBeLessThan(0.5);
});
