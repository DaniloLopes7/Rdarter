import { expect, test as original, type Locator, type Page } from '@playwright/test';
import type { Bloco, BlocoCodigo, BlocoElemento, BlocoTabela, BlocoTexto, Elemento, Moldura, Projeto } from '../../../nucleo/tipos';
import type { JanelaDeTeste } from './principal';

declare global { interface Window { teste: JanelaDeTeste } }

export { expect };
export const RELATORIO = '/exemplos/Relatório de vendas', PAINEL = '/exemplos/Painel do trimestre';

/** A janela do app no navegador, com a ponte de memória. Lê o documento em edição e o que chegou ao "disco". */
export class AppDeTeste {
  /** Erros que o próprio teste provoca, por exemplo uma imagem que não existe. */
  readonly errosEsperados: RegExp[] = [];
  readonly erros: string[] = [];
  constructor(readonly page: Page) {
    page.on('pageerror', e => this.erros.push(`exceção: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') this.erros.push(`console: ${m.text()} ${m.location().url}`); });
  }

  async abrir(tela?: string, opcoes: Record<string, string | number> = {}) {
    const q = new URLSearchParams({ ...(tela && { tela }), ...Object.fromEntries(Object.entries(opcoes).map(([k, v]) => [k, String(v)])) });
    await this.page.goto(`/?${q}`);
    await this.page.locator('.rd-janela > :not(.rd-lugar-do-aviso)').first().waitFor();
    await this.page.evaluate(() => document.fonts.ready.then(() => undefined));
  }
  /** Um projeto montado pelo teste, aberto em Montar. */
  async abrirProjeto(p: Projeto, opcoes: Record<string, string | number> = {}) {
    await this.abrir('Projetos', opcoes);
    await this.page.evaluate(q => window.teste.abrirProjeto(q), p);
    await expect(this.page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue(p.titulo);
  }

  // ----- Estado -----
  projeto(): Promise<Projeto> { return this.page.evaluate(() => window.teste.estado.documento.getState().projeto!); }
  async bloco<T extends Bloco = Bloco>(id: string): Promise<T> {
    const b = (await this.projeto()).secoes.flatMap(s => s.blocos).find(q => q.id === id);
    if (!b) throw new Error(`O bloco ${id} não está no documento.`);
    return b as T;
  }
  async moldura(id: string): Promise<Moldura> { return (await this.bloco(id)).moldura!; }
  async html(id: string) { return (await this.bloco<BlocoTexto>(id)).html; }
  async codigo(id: string) { return (await this.bloco<BlocoCodigo>(id)).r; }
  async celulas(id: string) { return (await this.bloco<BlocoTabela>(id)).linhas; }
  async campos(id: string) { return (await this.bloco<BlocoElemento>(id)).campos; }
  /** Ids por página, na ordem do documento. */
  async ordem() { return (await this.projeto()).secoes.map(s => s.blocos.map(b => b.id)); }
  selecao(): Promise<readonly string[]> { return this.page.evaluate(() => window.teste.estado.interface.getState().selecao); }
  passos() { return this.page.evaluate(() => window.teste.estado.documento.getState().passado.length); }
  elementos(): Promise<readonly Elemento[]> { return this.page.evaluate(() => window.teste.estado.biblioteca.getState().elementos); }
  rascunho() { return this.page.evaluate(() => window.teste.estado.rascunho.getState().rascunho); }
  alturaNatural(id: string) { return this.page.evaluate(q => window.teste.estado.medidas.getState().alturas[q], id); }
  /** O que está gravado na ponte, e não na janela. */
  async disco(pasta?: string): Promise<Projeto | undefined> {
    return this.page.evaluate(p => { const { ponte, estado } = window.teste; return ponte.fingir.lerDisco(p ?? estado.documento.getState().pasta!); }, pasta);
  }
  /** Espera a gravação automática e confere que o disco ficou igual ao documento. */
  async gravado() {
    await expect.poll(() => this.page.evaluate(() => {
      const { ponte, estado } = window.teste, d = estado.documento.getState();
      return d.gravacao === 'salvo' && JSON.stringify(ponte.fingir.lerDisco(d.pasta!)) === JSON.stringify(d.projeto);
    }), { message: 'o documento em edição está gravado no disco' }).toBe(true);
  }

  // ----- Partes da tela -----
  no(id: string): Locator { return this.page.locator(`#bloco-${id}`); }
  conteudo(id: string): Locator { return this.page.locator(`#conteudo-${id}`); }
  get barra() { return this.page.getByRole('region', { name: 'Barra lateral' }); }
  get folhas() { return this.page.getByRole('region', { name: 'Documento' }); }
  get painel() { return this.page.getByRole('region', { name: 'Propriedades' }); }
  get aviso() { return this.page.locator('.rd-aviso'); }
  botao(nome: string | RegExp, dentro: Page | Locator = this.page) { return dentro.getByRole('button', { name: nome, exact: typeof nome === 'string' }); }
  paleta(nome: string) { return this.barra.locator('.rd-paleta').getByRole('button', { name: nome, exact: true }); }

  /** Aperta, anda em passos e só solta quando mandarem: o meio do arraste também é conferido. */
  async segurar(de: Locator | Ponto, ate: Ponto, passos = 12) {
    const inicio = 'x' in de ? de : await centro(de);
    await this.page.mouse.move(inicio.x, inicio.y);
    await this.page.mouse.down();
    await this.page.mouse.move(inicio.x + Math.sign(ate.x - inicio.x) * 5, inicio.y + Math.sign(ate.y - inicio.y) * 5);
    await this.page.mouse.move(ate.x, ate.y, { steps: passos });
  }
  async arrastar(de: Locator | Ponto, ate: Ponto, passos?: number) {
    await this.segurar(de, ate, passos);
    await this.page.mouse.up();
  }
  /** Leva o controle deslizante até o valor, pelo teclado, como uma pessoa sem mouse. */
  async deslizar(controle: Locator, valor: number) {
    await controle.focus();
    const passo = Number(await controle.getAttribute('step')) || 1, agora = Number(await controle.inputValue());
    for (let n = Math.round(Math.abs(valor - agora) / passo); n > 0; n--) await controle.press(valor > agora ? 'ArrowRight' : 'ArrowLeft');
    await expect(controle).toHaveValue(String(valor));
  }
}
export interface Ponto { x: number; y: number }

export async function caixaDe(l: Locator) {
  const c = await l.boundingBox();
  if (!c) throw new Error(`${l} não está na tela.`);
  return c;
}
export async function centro(l: Locator): Promise<Ponto> {
  await l.scrollIntoViewIfNeeded();
  const c = await caixaDe(l);
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
}

/** Todo teste falha se a janela lançar uma exceção ou escrever um erro no console. */
export const test = original.extend<{ app: AppDeTeste }>({
  app: async ({ page }, use) => {
    const app = new AppDeTeste(page);
    await use(app);
    expect(app.erros.filter(e => !app.errosEsperados.some(r => r.test(e))), 'erros na janela').toEqual([]);
  },
});
