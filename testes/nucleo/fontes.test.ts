import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { FONTES_DO_APP, familiaCss, fontesUsadas, juntarFonte, nomeDeFonteValido, pesosDaFonte } from '../../nucleo/fontes';
import { estiloCss } from '../../nucleo/json-para-qmd';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';

const projeto = (...blocos: Bloco[]): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 'T', pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo: 'fluxo', blocos }] });
it('todas as fontes do catálogo têm os arquivos e estão na folha de estilo do editor', () => {
  const css = readFileSync('editor/fontes.css', 'utf8');
  for (const f of FONTES_DO_APP) for (const [estilo, pesos] of [['normal', f.pesos], ['italic', f.italico]] as const) for (const peso of pesos) {
    const nome = `${f.arquivo}-${peso}-${estilo}.woff2`;
    expect(existsSync(f.pacote ? `node_modules/@fontsource/${f.pacote}/files/${nome}` : `estilos/fontes/${nome}`), nome).toBe(true);
    expect(css, nome).toContain(f.pacote ? `@fontsource/${f.pacote}/latin-${peso}${estilo === 'italic' ? '-italic' : ''}.css` : `estilos/fontes/${nome}`);
  }
});
it('tem as fontes do Guia-R', () => {
  for (const nome of ['Newsreader', 'Newsreader Display', 'Hanken Grotesk', 'JetBrains Mono', 'Fira Mono']) expect(FONTES_DO_APP.map(f => f.nome)).toContain(nome);
});
it('o nome da fonte não escapa do CSS', () => {
  for (const ruim of ["a'; color: red", 'a"b', 'a;b', '', 'a\nb', '<b>', 'x'.repeat(90)]) expect(nomeDeFonteValido(ruim), ruim).toBe(false);
  expect(familiaCss('Minha Fonte')).toBe("'Minha Fonte', sans-serif");
});
it('o documento leva só as fontes que usa, também as de um elemento', () => {
  const nomes = (p: Projeto) => fontesUsadas(p).map(f => f.nome);
  expect(nomes(projeto())).toEqual(['Times New Roman', 'Inter', 'JetBrains Mono']);
  expect(nomes(projeto({ tipo: 'texto', id: 'b1', html: '', estilo: { fonte: 'Lora' } }))).toContain('Lora');
  expect(nomes(projeto({ tipo: 'elemento', id: 'b1', modelo: 'm', campos: {}, copia: { html: '', css: "p{font-family:'Fira Mono'}" } }))).toContain('Fira Mono');
});
it('os pesos de uma fonte importada são os que ela tem', () => {
  const f = { nome: 'Minha', arquivo: 'fontes/a.ttf', peso: 300, italico: false };
  expect(pesosDaFonte('Minha', [f, { ...f, arquivo: 'fontes/b.ttf', peso: 700 }])).toEqual([300, 700]);
  expect(pesosDaFonte('Minha', [{ ...f, peso: 200, pesoMaximo: 400 }])).toEqual([200, 300, 400]);
  expect(juntarFonte(juntarFonte(projeto(), f), f).fontes).toHaveLength(1);
});
it('peso, espaço entre letras e texto justificado chegam ao CSS', () => {
  expect(estiloCss({ peso: 300, espacamento: 0.18, alinhamento: 'justify' })).toBe('text-align: justify; font-weight: 300; letter-spacing: 0.18em');
  expect(estiloCss({ peso: 300, negrito: true })).toBe('font-weight: 700');
});
it('o projeto guarda as fontes e recusa caminho para fora da pasta', () => {
  const com = (arquivo: string) => validarProjeto({ ...projeto(), fontes: [{ nome: 'A', arquivo, peso: 400, italico: false }] });
  const bom = com('fontes/a.ttf');
  expect(bom.ok && bom.projeto.fontes).toHaveLength(1);
  for (const ruim of ['../a.ttf', '/etc/a.ttf', 'fontes/a.exe', 'C:\\a.ttf']) expect(com(ruim).ok, ruim).toBe(false);
});
