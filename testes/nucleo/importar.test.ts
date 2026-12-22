import { it, expect } from 'vitest';
import { importarR, importarPandoc, prepararMarkdown } from '../../nucleo/importar';
import { todosOsBlocos } from '../../nucleo/blocos';
import { validarProjeto } from '../../nucleo/validar';

const str = (c: string) => ({ t: 'Str', c });
const paragrafo = (s: string) => ({ t: 'Para', c: [str(s)] });
it('preserva linhas e ignora seções dentro de aspas e chamadas', () => {
  const r = '# Ação ----\nx <- "oi\n# Falsa ====\n"\n# Outra ####\nf(\n# dentro ----\n1)\n';
  const { projeto } = importarR(r, 'teste');
  expect(todosOsBlocos(projeto)).toMatchObject([
    { html: '<p>Ação</p>' },
    { r: 'x <- "oi\n# Falsa ====\n"' },
    { html: '<p>Outra</p>' },
    { r: 'f(\n# dentro ----\n1)' },
  ]);
  expect(todosOsBlocos(importarR('', 'vazio').projeto)).toMatchObject([{ r: '' }]);
});
it('protege cercas longas e lê opções literais sem interpretar expressões', () => {
  const fonte = [
    '    ````{r nome, fig.cap="a, echo=TRUE", echo=FALSE}',
    '    knitr::opts_chunk$set(echo=FALSE, eval=f(), results="hide")',
    '    ```',
    '    ````',
    '~~~{r}',
    '#| eval: false',
    'x',
    '~~~',
    '```{python}',
    'print(1)',
    '```',
    '```{r, include=FALSE}',
    'y',
  ].join('\n');
  const { trechos } = prepararMarkdown(fonte, 'chave');
  const blocks = ['falso', ...trechos.keys()].map((id) => ({ t: 'RawBlock', c: ['rdarter', id] }));
  const { projeto, avisos } = importarPandoc({ blocks }, 'X', trechos);
  expect(todosOsBlocos(projeto).slice(-4)).toMatchObject([
    { mostrarCodigo: false, r: expect.stringContaining('```') },
    { mostrarCodigo: false, mostrarResultado: false, executar: false, r: 'x' },
    { tipo: 'texto', html: '<p>print(1)</p>' },
    { r: 'y', executar: true, mostrarResultado: false, mostrarCodigo: false },
  ]);
  expect(avisos.join()).toContain('python');
});
it('separa células mescladas, agrupa perdas e escapa texto', () => {
  const celula = [[], {}, 1, 2, [paragrafo('ação')]];
  const tabela = {
    t: 'Table',
    c: [[], [], [[{ t: 'AlignRight' }], [{ t: 'AlignCenter' }]], [[], [[[], [celula]]]], [], [[], []]],
  };
  const formula = { t: 'Math', c: [{}, '<x>'] };
  const { projeto, avisos } = importarPandoc(
    { blocks: [tabela, { t: 'Para', c: [formula, formula, { t: 'Code', c: [[], 'r x'] }] }] },
    'A',
  );
  expect(todosOsBlocos(projeto).slice(1)).toMatchObject([
    { linhas: [['ação', '']], alinhamentos: ['right', 'center'] },
    { html: '<p>&#60;x&#62;&#60;x&#62;r x</p>' },
  ]);
  expect(avisos).toHaveLength(3);
  expect(avisos.join()).toContain('Fórmulas — 2');
  expect(validarProjeto(projeto).ok).toBe(true);
});

it('agrupa parágrafos, citações e listas e conserva o conteúdo sem executar R no texto', () => {
  const div = (classe: string) => ({ t: 'Div', c: [['', [classe], []], [paragrafo(classe)]] });
  const { projeto, avisos } = importarPandoc(
    {
      blocks: [
        paragrafo('Início'),
        { t: 'BlockQuote', c: [paragrafo('Trecho')] },
        { t: 'BulletList', c: [[paragrafo('Item')]] },
        div('panel-tabset'),
        div('columns'),
        div('callout-tip'),
        {
          t: 'Para',
          c: [
            { t: 'Note', c: [paragrafo('nota')] },
            { t: 'Cite', c: [[], [str('@ref')]] },
            { t: 'Code', c: [[], 'r x'] },
          ],
        },
      ],
    },
    'Exemplo',
  );
  expect(todosOsBlocos(projeto)).toMatchObject([
    { tipo: 'texto' },
    {
      html: '<p>Início</p><p>Trecho</p><ul><li><p>Item</p></li></ul><p>panel-tabset</p><p>columns</p><p>callout-tip</p><p> (nota)@refr x</p>',
    },
  ]);
  expect(avisos).toHaveLength(6);
});
it('não divide uma soma na linha de comentário', () => {
  const r = 'x <- 1 +\n# Ainda na soma ----\n2';
  expect(todosOsBlocos(importarR(r, 'x').projeto)).toMatchObject([{ r }]);
});

it('seções seguidas no .R não criam bloco de código vazio', () => {
  const { projeto } = importarR('\n# Um ----\n# Dois ----\nx\n# Três ----\n', 'teste');
  expect(todosOsBlocos(projeto)).toMatchObject([{ html: '<p>Um</p>' }, { html: '<p>Dois</p>' }, { r: 'x' }, { html: '<p>Três</p>' }]);
});
