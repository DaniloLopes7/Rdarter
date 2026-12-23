import { expect, it } from 'vitest';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { fontesUsadas } from '../../nucleo/fontes';
import { projetoParaHtml } from '../../nucleo/json-para-qmd';
import { fontesQueFaltam, paginaParaModelo } from '../../nucleo/modelo-de-pagina';
import type { BlocoElemento, Projeto } from '../../nucleo/tipos';
import { validarElemento, validarProjeto } from '../../nucleo/validar';

const bloco: BlocoElemento = { tipo: 'elemento', id: 'b1', modelo: 'a', campos: { x: 'um', y: 'dois' }, fontes: { y: 'Minha Letra' }, copia: { html: '<p>{{x}}{{y}}</p>', css: '', fontes: { x: 'Lora', y: 'Inter' } } };
const projeto: Projeto = { formato: 'rdarter/projeto', versao: 2, titulo: 't', pagina: PAGINA_PADRAO, fontes: [{ nome: 'Minha Letra', arquivo: 'fontes/m.ttf', peso: 400, italico: false }], secoes: [{ id: 's1', modo: 'fluxo', blocos: [bloco] }] };

it('a fonte deste uso vale mais que a do elemento, e as duas seguem para o PDF', () => {
  const html = projetoParaHtml(projeto, {}, {}, r => r);
  expect(html).toMatch(/Lora[^>]*>um</);
  expect(html).toMatch(/Minha Letra[^>]*>dois</);
  expect(fontesUsadas(projeto).map(f => f.nome)).toContain('Lora');
  expect(paginaParaModelo(projeto, 's1', 'M', [])?.fontes).toHaveLength(1);
  expect(fontesQueFaltam({ ...projeto, fontes: [] })).toEqual(['Minha Letra']);
});
it('o validador guarda as fontes boas e recusa as que sairiam do estilo', () => {
  const r = validarProjeto(projeto);
  expect(r.ok && r.projeto.secoes[0]!.blocos[0]).toEqual(bloco);
  expect(validarProjeto({ ...projeto, secoes: [{ id: 's1', modo: 'fluxo', blocos: [{ ...bloco, fontes: { x: 'a;b' } }] }] }).ok).toBe(false);
  const el = { formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'a', rotulo: 'A', html: '{{x}}', css: '', campos: ['x'], exemplo: {} };
  expect(validarElemento({ ...el, fontes: { x: 'Lora' } })).toMatchObject({ ok: true, elemento: { fontes: { x: 'Lora' } } });
  expect(validarElemento({ ...el, fontes: { x: "a'" } }).ok).toBe(false);
  expect(validarElemento(el)).toMatchObject({ ok: true });
});
