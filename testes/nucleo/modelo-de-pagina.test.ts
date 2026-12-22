import { expect, it } from 'vitest';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { PAGINAS_PRONTAS } from '../../nucleo/paginas-prontas';
import { inserirModelo, paginaParaModelo } from '../../nucleo/modelo-de-pagina';
import { projetoParaHtml, paginaCss } from '../../nucleo/json-para-qmd';
import type { Moldura, Projeto } from '../../nucleo/tipos';
import { validarModeloDePagina } from '../../nucleo/validar';

const moldura: Moldura = { x: 21, y: 29.7, largura: 105, altura: 100, alturaAutomatica: false };
const p: Projeto = {
  formato: 'rdarter/projeto', versao: 2, titulo: 'T', pagina: { ...PAGINA_PADRAO, fundo: '#f7f7f5' },
  fontes: [{ nome: 'Minha', arquivo: 'fontes/m.ttf', peso: 400, italico: false }, { nome: 'Outra', arquivo: 'fontes/o.ttf', peso: 400, italico: false }],
  secoes: [{ id: 's1', modo: 'fluxo', blocos: [] }, { id: 's2', modo: 'livre', rodape: false, blocos: [
    { tipo: 'folhas', id: 'b1', composicao: 'capitulo', semente: 101, topo: 0.4, moldura, grupo: 'g1', desenho: { largura: 8, altura: 1, pontos: 'gA==' } },
    { tipo: 'texto', id: 'b2', html: '<p>Título</p>', estilo: { fonte: 'Minha' }, moldura, grupo: 'g1' },
  ] }],
};
const modelo = paginaParaModelo(p, 's2', 'Capa de capítulo', ['capa-de-capitulo'])!;
it('o modelo leva o fundo do documento e só as fontes da página', () => {
  expect(modelo.nome).toBe('capa-de-capitulo-2');
  expect(modelo.secao.fundo).toBe('#f7f7f5');
  expect(modelo.fontes!.map(f => f.nome)).toEqual(['Minha']);
  expect(validarModeloDePagina(modelo).ok).toBe(true);
  expect(validarModeloDePagina({ ...modelo, arquivos: { '../x': '' } }).ok).toBe(false);
});
it('cada uso ganha nomes novos e outra semente, e o resto da página se repete', () => {
  let n = 500;
  const um = inserirModelo(p, modelo, 1, () => ++n), dois = inserirModelo(um.projeto, modelo, um.projeto.secoes.length, () => ++n);
  expect(dois.projeto.secoes).toHaveLength(4);
  expect(um.projeto.secoes[1]!.id).toBe(um.secao);
  const [a, b] = [um.projeto.secoes[1]!, dois.projeto.secoes.at(-1)!];
  expect([a, b].map(s => s.blocos[0]).map(b => b?.tipo === 'folhas' && b.semente)).toEqual([501, 502]);
  expect(a.blocos[0]).not.toHaveProperty('desenho');
  const ids = dois.projeto.secoes.flatMap(s => s.blocos.map(x => x.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(a.blocos[0]!.grupo).toBe(a.blocos[1]!.grupo);
  expect(a.blocos[0]!.grupo).not.toBe('g1');
  expect(a.blocos[1]!.moldura).toEqual(moldura);
});
it('em outro papel, as molduras acompanham', () => {
  const { projeto } = inserirModelo({ ...p, pagina: { ...p.pagina, tamanho: 'A5' } }, modelo, p.secoes.length, () => 1);
  expect(projeto.secoes.at(-1)!.blocos[1]!.moldura!.x).toBeCloseTo(14.8, 1);
  expect(projeto.pagina.tamanho).toBe('A5');
});
it('o fundo pinta a folha inteira, no documento e em uma página', () => {
  const q = { ...p, secoes: [p.secoes[0]!, { ...p.secoes[1]!, fundo: '#abc' }] };
  const css = paginaCss(q.pagina, 'T', '', q.secoes), html = projetoParaHtml(q, {}, {}, t => t);
  expect(css).toContain('background: #f7f7f5;');
  expect(css).toMatch(/@page fundo-1-inteira \{[^}]*margin: 0;/);
  expect(html).toContain('class="pagina livre inteira fundo-1"');
  expect(html).toContain('class="pagina fluxo"');
});
it('cabeçalho e número inicial', () => {
  const css = paginaCss({ ...PAGINA_PADRAO, primeiraPagina: 17, cabecalho: { texto: 'Um "capítulo"', numero: true, fonte: 'Hanken Grotesk' } }, 'T', '');
  expect(css).toContain('counter-reset: page 16');
  expect(css).toContain('@top-left { content: "Um \\"capítulo\\""');
  expect(css).not.toContain('counter(pages)');
  expect(paginaCss(PAGINA_PADRAO, 'T', '')).not.toContain('@top');
});

it('as páginas que vêm com o app são válidas e entram sem o desenho', () => {
  expect(PAGINAS_PRONTAS.map(m => validarModeloDePagina(m).ok)).toEqual([true, true]);
  for (const m of PAGINAS_PRONTAS) expect(m.secao.blocos.filter(b => b.tipo === 'folhas' && !b.desenho)).toHaveLength(1);
});
