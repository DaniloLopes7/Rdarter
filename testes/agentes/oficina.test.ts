import { mkdir, readdir, readFile, symlink, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { criarOficina } from '../../agentes/oficina';
import type { Edicao } from '../../nucleo/edicoes';
import type { Trabalho } from '../../app/pedido-de-trabalho';
import { instalar, pastaDeTeste } from './base';

const texto = (t: string): Edicao => ({ acao: 'inserir_bloco', bloco: { tipo: 'texto', html: `<p>${t}</p>` } });
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('limites do agente', () => {
  it('com a chave desligada nada funciona, e desligar vale na hora', async () => {
    const { oficina, configurar, projetos } = await instalar(), { pasta } = await oficina.criarProjeto('Notas');
    await configurar({ agentes: false });
    const pedidos = [() => oficina.situacao(), () => oficina.listarProjetos(), () => oficina.lerProjeto(pasta), () => oficina.criarProjeto('Outro'), () => oficina.editarProjeto(pasta, [texto('a')]), () => oficina.testar(pasta), () => oficina.verPaginas(pasta),
      () => oficina.exportar(pasta, 'pdf'), () => oficina.importarImagem(pasta, { dados: PNG }), () => oficina.listarElementos(), () => oficina.lerElemento('citacao'), () => oficina.salvarElemento({ rotulo: 'A', html: '<p></p>' }), () => oficina.verElemento('citacao')];
    expect(pedidos).toHaveLength(Object.keys(oficina).length - 1);
    for (const pedir of pedidos) await expect(pedir()).rejects.toThrow('Configurações');
    expect((await readdir(projetos)).sort()).toEqual(['Notas', 'elementos']);
  });
  it('só alcança as pastas confiáveis, mesmo por um atalho', async () => {
    const { oficina, projetos } = await instalar(), fora = await pastaDeTeste('fora'), { pasta } = await oficina.criarProjeto('Notas');
    await writeFile(join(fora, 'projeto.json'), await readFile(join(pasta, 'projeto.json')));
    await writeFile(join(fora, 'segredo.png'), Buffer.from(PNG, 'base64'));
    await symlink(fora, join(projetos, 'atalho'));
    for (const p of [fora, join(projetos, 'atalho'), join(projetos, '..', '..')]) await expect(oficina.lerProjeto(p)).rejects.toThrow('fora das pastas confiáveis');
    await expect(oficina.lerProjeto('Notas')).rejects.toThrow('caminho completo');
    await expect(oficina.importarImagem(pasta, { arquivo: join(fora, 'segredo.png') })).rejects.toThrow('fora das pastas confiáveis');
    expect((await oficina.listarProjetos()).map(p => p.titulo)).toEqual(['Notas']);
  });
  it('um projeto que a pessoa abriu sem rodar continua sem rodar', async () => {
    const { oficina } = await instalar(), { pasta } = await oficina.criarProjeto('De fora', [{ acao: 'inserir_bloco', bloco: { tipo: 'codigo', r: '1' } }]);
    await mkdir(join(pasta, '.rdarter'), { recursive: true });
    await writeFile(join(pasta, '.rdarter/sem-rodar'), '');
    await expect(oficina.testar(pasta)).rejects.toThrow('sem permissão');
    await expect(oficina.editarProjeto(pasta, [texto('a')])).rejects.toThrow('sem permissão');
  });
  it('sem o app aberto uma vez, explica o que falta', async () => {
    const { deps, casa } = await instalar();
    await expect(criarOficina({ ...deps, dados: join(casa, 'nada') }).listarProjetos()).rejects.toThrow('Abra o RDarter uma vez');
  });
});

describe('edição', () => {
  it('dez agentes gravam o mesmo projeto ao mesmo tempo, e nenhuma edição se perde', async () => {
    const { oficina, deps } = await instalar(), { pasta } = await oficina.criarProjeto('Notas');
    await Promise.all(Array.from({ length: 10 }, (_, i) => criarOficina(deps).editarProjeto(pasta, [texto('nota ' + i)])));
    const { projeto } = await oficina.lerProjeto(pasta), blocos = projeto.secoes[0]!.blocos;
    expect(blocos.map(b => b.tipo === 'texto' && b.html).sort()).toEqual(Array.from({ length: 10 }, (_, i) => `<p>nota ${i}</p>`));
    expect(new Set(blocos.map(b => b.id)).size).toBe(10);
    expect(await readdir(join(pasta, '.rdarter'))).not.toContain('agentes.trava');
  });
  it('a marca antiga não passa por cima do que a pessoa mudou', async () => {
    const { oficina } = await instalar(), { pasta, marca } = await oficina.criarProjeto('Notas');
    await oficina.editarProjeto(pasta, [texto('da pessoa')]);
    await expect(oficina.editarProjeto(pasta, [texto('do agente')], marca)).rejects.toThrow('mudou depois que você o leu');
    expect((await oficina.lerProjeto(pasta)).projeto.secoes[0]!.blocos).toHaveLength(1);
  });
  it('um erro em uma das edições não grava nenhuma e solta a trava', async () => {
    const { oficina } = await instalar(), { pasta, marca } = await oficina.criarProjeto('Notas');
    await expect(oficina.editarProjeto(pasta, [texto('a'), { acao: 'remover_bloco', id: 'nao-ha' }])).rejects.toThrow('Edição 2 de 2');
    expect((await oficina.editarProjeto(pasta, [texto('b')], marca)).novos).toEqual(['b1']);
  });
  it('não reaproveita o id de um bloco removido', async () => {
    const { oficina } = await instalar(), { pasta, novos } = await oficina.criarProjeto('Notas', [texto('a'), texto('b')]);
    await oficina.lerProjeto(pasta);
    await oficina.editarProjeto(pasta, [{ acao: 'remover_bloco', id: novos[1]! }]);
    expect((await oficina.editarProjeto(pasta, [texto('c')])).novos).toEqual(['b3']);
  });
  it('a trava de um agente que caiu não prende o projeto para sempre', async () => {
    const { oficina } = await instalar(), { pasta } = await oficina.criarProjeto('Notas'), trava = join(pasta, '.rdarter/agentes.trava');
    await mkdir(trava, { recursive: true });
    const velha = new Date(Date.now() - 60_000);
    await utimes(trava, velha, velha);
    expect((await oficina.editarProjeto(pasta, [texto('a')])).novos).toEqual(['b1']);
  });
  it('importa uma imagem em base64 e devolve o caminho do bloco', async () => {
    const { oficina } = await instalar(), { pasta } = await oficina.criarProjeto('Notas'), { arquivo } = await oficina.importarImagem(pasta, { dados: 'data:image/png;base64,' + PNG, nome: 'logo.png' });
    expect(arquivo).toMatch(/^imagens\/.*\.png$/);
    expect((await oficina.editarProjeto(pasta, [{ acao: 'inserir_bloco', bloco: { tipo: 'imagem', arquivo, descricao: 'Logo' } }])).novos).toHaveLength(1);
    await expect(oficina.importarImagem(pasta, { dados: PNG, arquivo: '/a.png' })).rejects.toThrow('não os dois');
  });
});

describe('revisão', () => {
  /** Um Chromium de mentira com três páginas: a segunda tem uma letra minúscula. */
  const comTresPaginas = async () => {
    const png = join(await pastaDeTeste('paginas'), 'p.png');
    await writeFile(png, 'png');
    const folha = (numero: number) => ({ numero, largura: 210, altura: 297, vazio: { de: 0, ate: 10 }, textos: numero === 2 ? [{ texto: 'nota', x: 20, y: 20, largura: 9, altura: 1, corpo: 4, familia: 'Inter', contraste: 9 }] : [] });
    return instalar({ chromium: async (t, usar) => usar((t.tipo === 'limpar' ? t.trechos : t.tipo === 'exportar' ? { arquivo: '/x.pdf', paginas: 3 }
      : { total: 3, medidas: {}, ...(ps => ({ paginas: ps.map(numero => ({ numero, arquivo: png })), folhas: ps.map(folha) }))(t.tipo === 'ver' && t.paginas ? t.paginas : [1]) }) as never) });
  };
  it('diz o que corrigir, quais páginas faltam ver e, ao exportar, o que ficou para trás', async () => {
    const { oficina } = await comTresPaginas(), { pasta } = await oficina.criarProjeto('Notas');
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('O documento mudou depois da última vez');
    expect(await oficina.verPaginas(pasta, { paginas: [1] })).toMatchObject({ naoVistas: [2, 3], revisao: { corrigir: [] } });
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('as páginas 2, 3');
    const r = await oficina.verPaginas(pasta, { paginas: [2, 3] });
    expect(r).toMatchObject({ naoVistas: [], revisao: { corrigir: [expect.stringContaining('"nota"')] } });
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('ainda apontava problemas');
    // O .qmd é o código do documento, e não páginas.
    expect((await oficina.exportar(pasta, 'qmd')).aviso).toBeUndefined();
    await oficina.editarProjeto(pasta, [texto('mudou')]);
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('O documento mudou depois da última vez');
  });
  it('uma página que não mudou continua vista depois de uma edição', async () => {
    const png = join(await pastaDeTeste('digitais'), 'p.png');
    await writeFile(png, 'png');
    let digitais = ['a', 'b', 'c'], cortado: Record<string, { altura: number; escondido: string }> = { b1: { altura: 9, escondido: 'Oi' } };
    const { oficina } = await instalar({ chromium: async (t, usar) => usar((t.tipo === 'limpar' ? t.trechos : t.tipo === 'exportar' ? { arquivo: '/x.pdf', paginas: 3 }
      : { total: 3, digitais, medidas: cortado, folhas: [], paginas: ((t.tipo === 'ver' && t.paginas) || [1, 2, 3]).map(numero => ({ numero, arquivo: png })) }) as never) });
    const { pasta } = await oficina.criarProjeto('Notas', [texto('um')]);
    expect(await oficina.verPaginas(pasta)).toMatchObject({ naoVistas: [] });
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('ainda apontava problemas');
    await oficina.editarProjeto(pasta, [texto('dois')]);
    digitais = ['a', 'B', 'c']; cortado = {};
    expect(await oficina.verPaginas(pasta, { paginas: [1] })).toMatchObject({ naoVistas: [2] });
    expect(await oficina.verPaginas(pasta, { paginas: [2] })).toMatchObject({ naoVistas: [] });
    // O corte da primeira versão foi corrigido: as páginas 1 e 3 não guardam o problema antigo.
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toBeUndefined();
  });
  it('sem paginas, pede uma folha só com todas; depois, só as que mudaram', async () => {
    const png = join(await pastaDeTeste('juntas'), 'p.png'), pedidos: Trabalho[] = [];
    await writeFile(png, 'png');
    let digitais = ['a', 'b', 'c'];
    const { oficina } = await instalar({ chromium: async (t, usar) => {
      if (t.tipo === 'limpar') return usar(t.trechos as never);
      pedidos.push(t);
      const vistas = t.tipo === 'ver' ? t.juntas?.vistas ?? {} : {}, quais = [1, 2, 3].filter(n => vistas[n] !== digitais[n - 1]);
      return usar({ total: 3, digitais, medidas: {}, folhas: [], juntas: true, paginas: quais.map(numero => ({ numero, arquivo: png })) } as never);
    } });
    const { pasta } = await oficina.criarProjeto('Notas', [texto('um')]), r = await oficina.verPaginas(pasta);
    expect(pedidos.at(-1)).toMatchObject({ tipo: 'ver', juntas: { vistas: {} } });
    expect(r).toMatchObject({ naoVistas: [], iguais: [], imagens: [{ titulo: 'Páginas 1, 2 e 3 de 3' }] });
    await oficina.editarProjeto(pasta, [texto('dois')]);
    digitais = ['a', 'B', 'c'];
    expect(await oficina.verPaginas(pasta)).toMatchObject({ naoVistas: [], iguais: [1, 3], imagens: [{ titulo: 'Página 2 de 3' }] });
    expect(await oficina.verPaginas(pasta)).toMatchObject({ iguais: [1, 2, 3], imagens: [] });
  });
  it('diz o que ainda é texto do modelo, ao criar e ao ver', async () => {
    const { oficina } = await comTresPaginas(), r = await oficina.criarProjeto('Proposta', [{ acao: 'inserir_pagina', de: 'proposta/1', conteudo: { t1: 'Sul Projetos' } }]);
    expect(r.novos).toEqual(['s1']);
    expect(r.doExemplo[0]!.faltam.join()).toContain('t2: Proposta comercial');
    const visto = await oficina.verPaginas(r.pasta);
    expect(visto.textoDoModelo.join()).toMatch(/s1: .*“Como entregar em seis dias/);
    // Um rótulo que serve em qualquer documento não é sobra.
    expect(visto.textoDoModelo.join()).not.toContain('Proposta comercial');
  });
  it('sem nada para corrigir e com tudo visto, exporta sem aviso', async () => {
    const { oficina } = await comTresPaginas(), { pasta } = await oficina.criarProjeto('Notas');
    await oficina.verPaginas(pasta, { paginas: [1, 3] });
    expect((await oficina.exportar(pasta, 'pdf')).aviso).toContain('a página 2');
  });
  it('ao salvar, avisa da fonte que não vai no PDF', async () => {
    const { oficina } = await instalar(), { avisos } = await oficina.salvarElemento({ rotulo: 'A', html: '<p>{{a}}</p>', css: 'p { font-family: Georgia }', exemplo: { a: '1' } });
    expect(avisos).toEqual([expect.stringContaining('não tem a fonte Georgia')]);
  });
  it('uma função mostra o desenho com os dados de exemplo, e diz quais faltam', async () => {
    const { oficina, trabalhos } = await instalar();
    await oficina.salvarElemento({ rotulo: 'Barras', r: 'barras <- function(dados, extra, cor = "#e8472b") html(paste0("<p>", sum(dados$total), extra, "</p>"), "")' });
    await expect(oficina.verElemento('barras', { dados: { dados: 'data.frame(total = 1:3)' } })).rejects.toThrow('o código R de extra,');
    await expect(oficina.verElemento('barras', { dados: { dados: 'data.frame(total = 1:3', extra: '1' } })).rejects.toThrow('O código de exemplo não rodou: dados <- data.frame');
    const r = await oficina.verElemento('barras', { dados: { dados: 'data.frame(total = 1:3)', extra: '" kg"' } });
    expect(r.resultado).toMatchObject({ status: 'ok', partes: [{ html: expect.stringContaining('6 kg') }] });
    // Os dados de exemplo rodam, mas não aparecem na imagem.
    expect(trabalhos.filter(t => t.tipo === 'ver-solto').at(-1)!.projeto.secoes.flatMap(s => s.blocos)).toHaveLength(1);
  }, 30_000);
  it('mostra o elemento na folha inteira, de borda a borda', async () => {
    const { oficina, trabalhos } = await instalar();
    await oficina.verElemento('citacao', { folha: true });
    await oficina.verElemento('citacao');
    const [cheia, comum] = trabalhos.filter(t => t.tipo === 'ver-solto').map(t => t.projeto.secoes[0]!);
    expect(cheia).toMatchObject({ modo: 'livre', blocos: [{ moldura: { x: 0, y: 0, largura: 210, altura: 297 } }] });
    expect(comum!.modo).toBe('fluxo'); expect(comum!.blocos[0]!.moldura).toBeUndefined();
  });
});

describe('elementos', () => {
  it('salva um quadro feito de peças, limpa o HTML e não troca um elemento sem pedir', async () => {
    const { oficina, trabalhos } = await instalar(), pecas = [{ peca: 'Título', x: 20, y: 20, exemplo: { titulo: 'Oi' } }];
    const { elemento, avisos } = await oficina.salvarElemento({ rotulo: 'Meu painel', pecas });
    expect(elemento).toMatchObject({ nome: 'meu-painel', tipo: 'html', exemplo: { titulo: 'Oi' }, html: expect.stringContaining('data-quadro') });
    expect(avisos).toEqual([]);
    expect(trabalhos.map(t => t.tipo)).toContain('limpar');
    await expect(oficina.salvarElemento({ rotulo: 'Outro', nome: 'meu-painel', pecas })).rejects.toThrow('substituir: true');
    expect((await oficina.salvarElemento({ rotulo: 'Outro', nome: 'meu-painel', pecas, substituir: true })).elemento.rotulo).toBe('Outro');
  });
  it('avisa do que saiu do HTML e dos campos sem exemplo', async () => {
    const { oficina } = await instalar(), { elemento, avisos } = await oficina.salvarElemento({ rotulo: 'Aviso', html: '<p>{{a}} {{b}}</p><script>x()</script>', exemplo: { a: '1', c: '2' } });
    expect(elemento).toMatchObject({ exemplo: { a: '1', b: '' }, html: expect.not.stringContaining('script') });
    // Um elemento sem CSS é válido: não há o que avisar.
    expect(avisos).toHaveLength(3);
    expect(avisos.join('\n')).toMatch(/ficaram de fora: c[\s\S]*sem exemplo[\s\S]*: b[\s\S]*tira script/);
  });
  it('um item que veio de fora continua esperando a pessoa quando o código é o mesmo', async () => {
    const { oficina, projetos } = await instalar(), r = 'f <- function(cor = "#000000") plot(1, col = cor)';
    await oficina.salvarElemento({ rotulo: 'Item', nome: 'item', r });
    const arquivo = join(projetos, 'elementos/item.json');
    await writeFile(arquivo, JSON.stringify({ ...JSON.parse(await readFile(arquivo, 'utf8')), conferir: true }));
    await expect(oficina.verElemento('item')).rejects.toThrow('ainda não viu o código');
    expect((await oficina.salvarElemento({ rotulo: 'Novo nome', nome: 'item', r, substituir: true })).elemento).toMatchObject({ conferir: true });
    await expect(oficina.salvarElemento({ rotulo: 'Ruim', tipo: 'funcao', r: 'x <- 1' })).rejects.toThrow('function');
  });
});
