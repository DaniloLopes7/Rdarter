import { describe, expect, it } from 'vitest';
import { aplicarEdicoes, type Edicao } from '../../nucleo/edicoes';
import { PAGINA_PADRAO, todosOsBlocos } from '../../nucleo/blocos';
import { lerLacunas } from '../../nucleo/lacunas';
import { MODELOS_NOVOS } from '../../nucleo/modelos/novos';
import { paletaDoDocumento } from '../../nucleo/recolorir';
import type { Parte } from '../../nucleo/compor';
import type { Projeto } from '../../nucleo/tipos';
import { matiz, volta } from '../../nucleo/tom';

const vazio = (): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'Teste', pagina: structuredClone(PAGINA_PADRAO), secoes: [{ id: 's1', modo: 'fluxo', blocos: [] }] });
const editar = (p: Projeto, ...edicoes: Edicao[]) => aplicarEdicoes(p, edicoes, []);
const textos = (p: Projeto, i: number) => Object.values(lerLacunas(p.secoes[i]!, i));

describe('inserir_pagina', () => {
  it('no documento vazio, ocupa o lugar da seção vazia e acerta o papel', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'noventa/1' }, { acao: 'inserir_pagina', de: 'noventa/3' });
    expect(r.projeto.secoes).toHaveLength(2);
    expect(r.projeto.pagina).toMatchObject({ orientacao: 'paisagem', rodape: { numero: false, titulo: false, data: false } });
    expect(r.novos).toEqual(r.projeto.secoes.map((s) => s.id));
    expect(new Set(todosOsBlocos(r.projeto).map((b) => b.id)).size).toBe(todosOsBlocos(r.projeto).length);
  });
  it('preenche, numera pelo lugar novo e diz o que ficou do exemplo, com o texto', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/1', conteudo: { t1: 'Sul Projetos' } }, { acao: 'inserir_pagina', de: 'proposta/3', conteudo: { t5: 'Prazos' } });
    expect(textos(r.projeto, 1)).toContain('Prazos');
    // O nome no alto se repete: escrito uma vez, vale nas outras páginas do mesmo modelo.
    expect(textos(r.projeto, 1)).toContain('Sul Projetos');
    expect(JSON.stringify(r.projeto.secoes[1])).toContain('<p>2</p>');
    const resto = r.doExemplo.find((x) => x.secao === r.projeto.secoes[0]!.id)!;
    expect(resto.faltam).toContainEqual(expect.stringMatching(/^t2: Proposta comercial$/));
    expect(resto.faltam.join()).not.toContain('Norte Consultoria');
  });
  it('páginas de modelos diferentes ficam com a mesma cor e a mesma letra', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/1', cor: '#c2185b' }, { acao: 'inserir_pagina', de: 'pesquisa/2' }, { acao: 'inserir_pagina', de: 'projeto/3' });
    for (const s of r.projeto.secoes) expect(volta(matiz(paletaDoDocumento({ ...r.projeto, secoes: [s] }).destaque), matiz('#c2185b')), s.id).toBeLessThan(14);
    const fontes = r.projeto.secoes.map((s) => new Set(s.blocos.flatMap((b) => (b.tipo === 'texto' ? [b.estilo!.fonte!] : []))));
    expect([...fontes[2]!]).toEqual(['Inter']);
  });
  it('uma foto de cor que briga com a escolhida dá lugar a outra, e a que a IA pediu fica', () => {
    const foto = (e: Partial<Extract<Edicao, { acao: 'inserir_pagina' }>>) => editar(vazio(), { acao: 'inserir_pagina', de: 'impacto/1', cor: '#ff7ab0', ...e }).projeto.secoes[0]!.blocos.find((b) => b.tipo === 'imagem')!;
    expect(foto({})).not.toMatchObject({ arquivo: 'imagens/app-vidro-verde.jpg' });
    expect(foto({ conteudo: { foto1: 'vidro-verde' } })).toMatchObject({ arquivo: 'imagens/app-vidro-verde.jpg' });
  });
  it('o papel não combina: diz o que fazer', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/1' }).projeto;
    expect(() => editar(r, { acao: 'inserir_pagina', de: 'noventa/1' })).toThrow(/noventa\/1.*deitada.*desenhar_pagina/s);
  });
  it('modelo ou página que não existe: mostra o que há', () => {
    expect(() => editar(vazio(), { acao: 'inserir_pagina', de: 'curriculo/1' })).toThrow(/curriculo.*proposta/s);
    expect(() => editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/9' })).toThrow(/4 páginas/);
  });
  it.each(MODELOS_NOVOS.map((m) => [m.chave, m] as const))('%s inteiro entra por páginas', (_, m) => {
    const r = editar(vazio(), ...m.paginas.map((_p, i): Edicao => ({ acao: 'inserir_pagina', de: `${m.chave}/${i + 1}` })));
    expect(r.projeto.secoes.map((s) => s.blocos.map(({ id: _i, camada: _c, ...b }) => b))).toEqual(m.criar().secoes.map((s) => s.blocos.map(({ id: _i, camada: _c, ...b }) => b)));
    expect(r.avisos).toEqual([]);
  });
});
describe('desenhar_pagina', () => {
  const partes: Parte[] = [{ tipo: 'titulo', texto: 'A fila caiu' }, { tipo: 'numero', valor: '−52%', texto: 'de espera' }, { tipo: 'grafico', desenho: 'colunas', nomes: ['a', 'b'], valores: [1, 2] }];
  it('entra como página livre, com a cor e o clima do pedido', () => {
    const r = editar(vazio(), { acao: 'desenhar_pagina', clima: 'calmo', cor: '#2f9e8f', cabecalho: ['Clínica'], partes: [...partes] });
    expect(r.projeto.secoes).toHaveLength(1);
    expect(r.projeto.secoes[0]).toMatchObject({ modo: 'livre', rodape: false });
    expect(r.doExemplo).toEqual([]);
  });
  it('o que não coube vira outra página, e a resposta avisa', () => {
    const muitas = Array.from({ length: 9 }, (_, i) => ({ tipo: 'tabela' as const, titulo: 'T' + i, linhas: ['a | b', '1 | 2', '3 | 4', '5 | 6'] })), r = editar(vazio(), { acao: 'desenhar_pagina', clima: 'painel', partes: [partes[0]!, ...muitas] });
    expect(r.projeto.secoes.length).toBeGreaterThan(1);
    expect(todosOsBlocos(r.projeto).filter((b) => b.tipo === 'tabela')).toHaveLength(9);
    expect(r.avisos.join()).toMatch(/não coube.*outras? /);
  });
  it('sem clima na primeira página, o assunto escolhe, e as outras seguem o mesmo', () => {
    const paginas = [{ partes: [{ tipo: 'titulo' as const, texto: 'Balanço financeiro do ano inteiro da cooperativa' }, partes[2]!] }, { partes: [{ tipo: 'titulo' as const, texto: 'Escola e alunos leem mais depois do recreio' }, partes[2]!] }];
    const r = editar(vazio(), ...paginas.map((p) => ({ acao: 'desenhar_pagina' as const, ...p })));
    for (const s of r.projeto.secoes) expect(s.blocos.find((b) => b.tipo === 'texto' && (b.estilo?.tamanho ?? 0) > 40)!.estilo).toMatchObject({ fonte: 'Inter', peso: 600 });
  });
  it('ao lado de uma página de modelo, a página desenhada repete o que está no alto dela', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/2', conteudo: { t1: 'Trilha Digital', t2: 'Proposta' } }, { acao: 'desenhar_pagina', partes: [...partes] });
    expect(JSON.stringify(r.projeto.secoes[1])).toContain('Trilha Digital');
    const depois = editar(r.projeto, { acao: 'desenhar_pagina', partes: [...partes] });
    expect(JSON.stringify(depois.projeto.secoes[2])).toContain('Trilha Digital');
  });
  it('sem clima e sem cor, segue o que o documento já usa', () => {
    const r = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/1', cor: '#c2185b' }, { acao: 'desenhar_pagina', partes: [...partes] });
    expect(volta(matiz(paletaDoDocumento({ ...r.projeto, secoes: [r.projeto.secoes[1]!] }).destaque), matiz('#c2185b'))).toBeLessThan(14);
  });
});
it('preencher troca textos de uma página que já existe, e mudar_cores troca o documento inteiro', () => {
  const p = editar(vazio(), { acao: 'inserir_pagina', de: 'proposta/1' }).projeto, id = p.secoes[0]!.id;
  const r = editar(p, { acao: 'preencher', secao: id, conteudo: { t1: 'Leste' } }, { acao: 'mudar_cores', destaque: '#7a3df0' });
  expect(textos(r.projeto, 0)).toContain('Leste');
  expect(volta(matiz(paletaDoDocumento(r.projeto).destaque), matiz('#7a3df0'))).toBeLessThan(12);
  expect(r.projeto.secoes[0]!.blocos.map((b) => b.id)).toEqual(p.secoes[0]!.blocos.map((b) => b.id));
});
it('tirar uma página acerta o número das que vêm depois', () => {
  const p = editar(vazio(), ...[1, 2, 3].map((n): Edicao => ({ acao: 'inserir_pagina', de: `proposta/${n}` }))).projeto, r = editar(p, { acao: 'remover_secao', id: p.secoes[1]!.id });
  expect(JSON.stringify(r.projeto.secoes[1])).toContain('<p>2</p>');
});
it('um erro em qualquer página não deixa nada pela metade', () => {
  const p = vazio(), antes = structuredClone(p);
  expect(() => editar(p, { acao: 'inserir_pagina', de: 'proposta/1' }, { acao: 'desenhar_pagina', partes: [{ tipo: 'numero' } as never] })).toThrow(/Edição 2 de 2.*falta valor.*Nada foi gravado/s);
  expect(p).toEqual(antes);
});
