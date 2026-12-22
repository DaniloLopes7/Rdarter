import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { abrirApp, ate, clicarEmFechar, escolher, fecharComoPessoa, novaBase, pedidos, semElectron, valor, type Aberto } from './apoio';
import { PAGINA_PADRAO } from '../../../nucleo/blocos';
import { enderecoDeArquivo } from '../../../nucleo/contrato';
import type { Projeto } from '../../../nucleo/tipos';

const fazer = (titulo: string): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo, pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos: [] }] });
const png = PNG.sync.write(new PNG({ width: 4, height: 3, fill: true }));
describe.skipIf(semElectron)('projetos no app de verdade', { timeout: 60_000 }, () => {
  let a: Aberto, b: Awaited<ReturnType<typeof novaBase>>;
  const ler = async (nome: string) => JSON.parse(await readFile(join(b.projetos, nome, 'projeto.json'), 'utf8'));
  const nome = () => a.janela.getByLabel('Nome do projeto');
  beforeAll(async () => { b = await novaBase(); a = await abrirApp(b.base); }, 60_000);
  afterAll(async () => { await a?.fechar(); await b?.apagar(); });

  it('abre sem erro no console nem violação da política de conteúdo', async () => {
    await a.janela.getByRole('heading', { name: 'Projetos' }).waitFor();
    expect(a.problemas).toEqual([]);
    const medidas = await a.app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]!; w.setSize(300, 300); return { visivel: w.isVisible(), conteudo: w.getMinimumSize() }; });
    expect(medidas.visivel).toBe(true);
    await ate(async () => (await a.janela.evaluate(() => innerWidth)) < 1100);
    const dentro = await a.janela.evaluate(() => [innerWidth, innerHeight]);
    expect(dentro[0]).toBeGreaterThanOrEqual(1024);
    expect(dentro[1]).toBeGreaterThanOrEqual(640);
    await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(1300, 850));
  });
  it('o menu está em português e o app é uma instância só', async () => {
    expect(await a.app.evaluate(({ Menu }) => Menu.getApplicationMenu()!.items.map(i => i.label))).toEqual(['Arquivo', 'Editar', 'Exibir', 'Ajuda']);
    // O menu existe só pelos atalhos: a barra do sistema não aparece, nem com Alt, e a página ocupa a janela toda.
    expect(await a.app.evaluate(({ BrowserWindow }) => { const j = BrowserWindow.getAllWindows()[0]!; return [j.isMenuBarVisible(), j.isMenuBarAutoHide()]; })).toEqual([false, false]);
    expect(await a.app.evaluate(({ app }) => app.hasSingleInstanceLock())).toBe(true);
  });
  it('cria, edita, grava sozinho, fecha e reabre', async () => {
    await a.janela.getByRole('button', { name: /^Exercícios/ }).click();
    await nome().fill('Lista de álgebra');
    const [pasta] = (await readdir(b.projetos)).filter(n => n !== 'elementos');
    await ate(async () => (await ler(pasta!)).titulo === 'Lista de álgebra');
    await a.janela.getByText('Salvo', { exact: true }).waitFor({ state: 'attached' });
    // Fechar logo depois de digitar não pode perder a última letra.
    await nome().fill('Lista de álgebra 2');
    await fecharComoPessoa(a);
    expect((await ler(pasta!)).titulo).toBe('Lista de álgebra 2');
    a = await abrirApp(b.base);
    await a.janela.getByRole('button', { name: 'Continuar' }).click();
    await expect.poll(() => nome().inputValue()).toBe('Lista de álgebra 2');
  });
  it('mudança externa vira pergunta, e a versão trocada fica no histórico', async () => {
    const [pasta] = (await readdir(b.projetos)).filter(n => n !== 'elementos'), arquivo = join(b.projetos, pasta!, 'projeto.json');
    await writeFile(arquivo, JSON.stringify({ ...await ler(pasta!), titulo: 'De fora' }));
    await nome().fill('De dentro');
    await a.janela.getByText('Qual versão manter?').waitFor();
    expect((await ler(pasta!)).titulo).toBe('De fora');
    await a.janela.getByRole('button', { name: 'Manter a desta janela' }).click();
    await ate(async () => (await ler(pasta!)).titulo === 'De dentro');
    const historico = join(b.projetos, pasta!, '.rdarter/historico');
    const versoes = await Promise.all((await readdir(historico)).map(n => readFile(join(historico, n), 'utf8')));
    expect(versoes.some(v => v.includes('De fora'))).toBe(true);

    await writeFile(arquivo, JSON.stringify({ ...await ler(pasta!), titulo: 'Outra vez de fora' }));
    await nome().fill('Perde esta');
    await a.janela.getByRole('button', { name: 'Usar a do disco' }).click();
    await expect.poll(() => nome().inputValue()).toBe('Outra vez de fora');
  });
  it('importa imagem e mostra pela URL do projeto', async () => {
    const pasta = join(b.projetos, (await readdir(b.projetos)).find(n => n !== 'elementos')!);
    const importar = (p: string, bytes: number[], n: string) => a.janela.evaluate(([p, bytes, n]) => window.rdarter!.projeto.importarImagem(p, { nome: n, dados: new Uint8Array(bytes) }), [p, bytes, n] as const);
    expect(valor(await importar(pasta, [...png], 'Foto #1 à 50%.jpeg'))).toEqual({ arquivo: 'imagens/Foto-1-à-50.png' });
    expect(await importar(pasta, [1, 2, 3], 'falsa.png')).toMatchObject({ ok: false, mensagem: expect.stringContaining('falsa.png') });
    await writeFile(join(b.base, 'escolhida.png'), png);
    await escolher(a.app, join(b.base, 'escolhida.png'));
    expect(valor(await a.janela.evaluate(p => window.rdarter!.projeto.importarImagem(p), pasta))).toEqual({ arquivo: 'imagens/escolhida.png' });
    const largura = (endereco: string) => a.janela.evaluate(src => new Promise<number>(f => { const i = new Image(); i.onload = () => f(i.naturalWidth); i.onerror = () => f(0); i.src = src; }), endereco);
    expect(await largura(enderecoDeArquivo(pasta, 'imagens/Foto-1-à-50.png'))).toBe(4);
    expect(await largura(enderecoDeArquivo(b.base, 'escolhida.png'))).toBe(0);
    a.problemas.length = 0;
  });
  it('exporta o .qmd com imagens, estilo e HTML limpo', async () => {
    const pasta = join(b.projetos, (await readdir(b.projetos)).find(n => n !== 'elementos')!), destino = join(b.base, 'saida');
    await mkdir(destino);
    const projeto = JSON.parse(await readFile(join(pasta, 'projeto.json'), 'utf8'));
    projeto.titulo = 'Aula: 1/2';
    projeto.secoes[0].blocos.push({ tipo: 'imagem', id: 'im', arquivo: 'imagens/escolhida.png' }, { tipo: 'texto', id: 'tx', html: '<p onclick="x()">oi<script>perigo()</script></p>' });
    await escolher(a.app, destino);
    const exportado = valor(await a.janela.evaluate(([p, d]) => window.rdarter!.projeto.exportarQmd(p, d), [pasta, projeto] as const))!;
    expect(exportado.arquivo).toBe(join(destino, 'Aula 12 (qmd)', 'Aula 12.qmd'));
    const texto = await readFile(exportado.arquivo, 'utf8');
    expect(texto).toMatch(/^---\ntitle: "Aula: 1\/2"\nformat:\n  html:\n    css: documento\.css\n---\n/);
    expect(texto).not.toMatch(/onclick|perigo/);
    expect(await readdir(join(destino, 'Aula 12 (qmd)'))).toEqual(expect.arrayContaining(['documento.css', 'imagens']));
    expect(await a.janela.evaluate(f => window.rdarter!.pdf.mostrarNaPasta(f), exportado.arquivo)).toMatchObject({ ok: true });
    expect(await a.janela.evaluate(([p, d]) => window.rdarter!.projeto.exportarQmd(p, d), [pasta, projeto] as const)).toEqual({ ok: true, valor: null });
  });
  it('duplica e exclui para a lixeira', async () => {
    await a.janela.getByRole('button', { name: 'Projetos', exact: true }).first().click();
    await a.janela.getByRole('button', { name: 'Duplicar Outra vez de fora' }).first().click();
    await a.janela.getByText('Cópia criada').waitFor();
    expect(await readdir(b.projetos)).toContain('Outra vez de fora (cópia)');
    await a.janela.getByRole('button', { name: 'Excluir Outra vez de fora (cópia)' }).click();
    // Só vai para a lixeira quando o prazo do Desfazer termina; trocar de projeto o encerra.
    await a.janela.getByRole('button', { name: /^Em branco/ }).click();
    await ate(async () => (await pedidos(a.app)).some(([q, c]) => q === 'lixeira' && c === join(b.projetos, 'Outra vez de fora (cópia)')), 15_000);
    const fora = await a.janela.evaluate(p => window.rdarter!.projeto.excluir(p), b.base);
    expect(fora.ok).toBe(false);
    expect(a.problemas).toEqual([]);
  });
  it('fechar com mudança não gravada espera a pessoa', async () => {
    const pasta = await a.janela.evaluate(async () => { const c = await window.rdarter!.configuracoes.ler(); return c.recentes[0]!; });
    const { chmod } = await import('node:fs/promises');
    await chmod(pasta, 0o500);
    await nome().fill('Não vai gravar');
    await clicarEmFechar(a.app);
    await a.janela.getByText('Sair sem salvar?').waitFor();
    // Passa do prazo em que o processo principal confere se a janela responde.
    await a.janela.waitForTimeout(6000);
    expect(a.app.process().exitCode).toBeNull();
    expect((await pedidos(a.app)).filter(([q]) => q === 'mensagem')).toEqual([]);
    await a.janela.getByRole('button', { name: 'Continuar editando' }).click();
    await chmod(pasta, 0o700);
    await fecharComoPessoa(a);
    expect(JSON.parse(await readFile(join(pasta, 'projeto.json'), 'utf8')).titulo).toBe('Não vai gravar');
  });
  it('fechar no meio de uma cópia espera o que já foi copiado ser apagado', async () => {
    const base = await novaBase();
    await mkdir(join(base.projetos, 'Grande/dados'), { recursive: true });
    await writeFile(join(base.projetos, 'Grande/projeto.json'), JSON.stringify(fazer('Grande')));
    for (let i = 0; i < 20; i++) await Promise.all(Array.from({ length: 1000 }, (_, k) => writeFile(join(base.projetos, 'Grande/dados', `${i}-${k}.csv`), 'x'.repeat(4000))));
    const outro = await abrirApp(base.base);
    try {
      await outro.janela.evaluate(p => { void window.rdarter!.projeto.duplicar(p); }, join(base.projetos, 'Grande'));
      await ate(async () => (await readdir(join(base.projetos, 'Grande (cópia)/dados')).catch(() => [])).length > 5000);
      await fecharComoPessoa(outro);
      expect((await readdir(base.projetos)).filter(n => n.startsWith('Grande'))).toEqual(['Grande']);
    } finally { await outro.fechar(); await base.apagar(); }
  });
});
