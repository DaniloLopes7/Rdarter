import { describe, expect, it } from 'vitest';
import { comUso, novoBloco, usoDoElemento } from '../../nucleo/blocos';
import { elementoPreenchido } from '../../nucleo/codigo-com-campos';
import { coresUsadas } from '../../nucleo/cor';
import { elementoParaBloco } from '../../nucleo/elemento';
import { fontesUsadas } from '../../nucleo/fontes';
import { medidaDoGrafico, projetoParaHtml, projetoParaQmd } from '../../nucleo/json-para-qmd';
import type { BlocoCodigo, ElementoHtml, Projeto } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { pagina } from './base';

const html = '<div class="quadro" data-quadro>\n  <b class="nome">{{titulo}}</b>\n  <div class="codigo-r">{{codigo_r}}</div>\n</div>';
const css = ".quadro { width: 640px; min-height: 90px; font-family: 'Lora' }\n.codigo-r { margin: 40px 0 0 20px; width: 500px; padding: 10px 26px; background: #123456 }";
const caixa: ElementoHtml = { formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'terminal', rotulo: 'Terminal', html, css, campos: ['titulo', 'codigo_r'], exemplo: { titulo: 'Conta', codigo_r: 'f <- function(d) { {{ d }} }\n1 + 1' } };
const bloco = () => elementoParaBloco(caixa, 'b1') as BlocoCodigo;
const projeto = (b: BlocoCodigo): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'T', pagina, secoes: [{ id: 's', modo: 'fluxo', blocos: [b] }] });

it('entra no documento como um bloco de código comum, com a caixa em volta', () => {
  const b = bloco();
  expect(b).toMatchObject({ ...novoBloco('codigo', 'b1'), r: caixa.exemplo['codigo_r'], caixa: { modelo: 'terminal', campos: { titulo: 'Conta' }, copia: { html, css } } });
  // Chaves duplas também são da linguagem R: não são campos a preencher.
  expect((elementoPreenchido(caixa, 'b1', {}) as BlocoCodigo).r).toBe(caixa.exemplo['codigo_r']);
  expect(usoDoElemento(b)?.modelo).toBe('terminal');
  expect((comUso(b, { campos: { titulo: 'Outra' } }) as BlocoCodigo).caixa).toMatchObject({ modelo: 'terminal', campos: { titulo: 'Outra' } });
});
it('o projeto guarda a caixa, e uma caixa sem cópia é recusada', () => {
  expect(validarProjeto(projeto(bloco()))).toMatchObject({ ok: true, projeto: { secoes: [{ blocos: [{ caixa: { modelo: 'terminal' } }] }] } });
  for (const ruim of [3, {}, { modelo: 'a', campos: {} }, { modelo: 'a', campos: {}, copia: { html: 1, css: '' } }])
    expect(validarProjeto(projeto({ ...bloco(), caixa: ruim as never })).ok).toBe(false);
});
it('uma caixa sem lugar para o código não o esconde: sai com aviso, e o código fica', () => {
  for (const semVaga of ['<div>Só texto</div>', '<div title="{{codigo_r}}">Só texto</div>']) {
    const r = validarProjeto(projeto({ ...bloco(), caixa: { modelo: 'terminal', campos: {}, copia: { html: semVaga, css: '' } } } as never));
    expect(r).toMatchObject({ ok: true, avisos: [expect.stringContaining('b1')], projeto: { secoes: [{ blocos: [{ tipo: 'codigo', r: caixa.exemplo['codigo_r'] }] }] } });
    expect(JSON.stringify(r)).not.toContain('Só texto');
  }
});
it('quem monta a caixa escolhe se o código entra rodando', () => {
  expect(bloco().executar).toBe(true);
  expect(elementoParaBloco({ ...caixa, html: html.replace('class="codigo-r"', 'class="codigo-r" data-sem-executar') }, 'b2')).toMatchObject({ executar: false });
});
it('fontes e cores da caixa contam como as de um elemento', () => {
  expect(fontesUsadas(projeto(bloco())).map(f => f.nome)).toContain('Lora');
  expect(coresUsadas(projeto(bloco()))).toContain('#123456');
});

describe('no .qmd', () => {
  const qmd = (b: BlocoCodigo) => projetoParaQmd(projeto(b), {});
  it('o trecho de R fica entre a abertura e o fim da caixa, com as opções de sempre', () => {
    const t = qmd(bloco());
    const abre = t.indexOf('<slot name="codigo">'), vaga = t.indexOf('<div slot="codigo">'), trecho = t.indexOf('```{r}'), fim = t.indexOf('</div></div></div>');
    expect(t).toContain('.bloco .codigo .com-caixa');
    expect([abre, vaga, trecho, fim].every((n, i, l) => n > 0 && (!i || n > l[i - 1]!))).toBe(true);
    expect(t).toContain('#| label: b1\n#| echo: true\n#| eval: true');
    expect(t).toContain('Conta</b>');
  });
  it('a opção Executar desligada vale na caixa', () => {
    expect(qmd({ ...bloco(), executar: false })).toContain('#| eval: false');
  });
  it('o gráfico sai na largura do espaço do código, e não na da folha', () => {
    expect(medidaDoGrafico(bloco(), pagina)[0]).toBeCloseTo((500 - 52) / 96, 2);
    const emFluxo = { ...bloco(), caixa: { modelo: 'x', campos: {}, copia: { html: '<div class="a">{{codigo_r}}</div>', css: '.a { padding: 24px }' } } };
    expect(medidaDoGrafico(emFluxo, pagina)[0]).toBeCloseTo(174 / 25.4 - 48 / 96, 2);
  });
});
it('a Prévia põe o código e o resultado na vaga, e respeita Executar', () => {
  const r = { b1: { status: 'ok' as const, saida: ['[1] 2'], avisos: [], erros: [], graficos: [] } };
  const h = projetoParaHtml(projeto(bloco()), {}, r, t => t);
  expect(h).toMatch(/<\/template><div slot="codigo"><pre class="fonte">[\s\S]*<pre class="resultado">\[1\] 2<\/pre>[\s\S]*<\/div><\/div><\/div>/);
  expect(projetoParaHtml(projeto({ ...bloco(), executar: false }), {}, r, t => t)).not.toContain('class="resultado"');
});
