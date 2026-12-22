import { expect, it } from 'vitest';
import { desempacotar, empacotar, enderecoDasFolhas, folhasEmSvg } from '../../nucleo/folhas';
import type { BlocoFolhas } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { PAGINA_PADRAO } from '../../nucleo/blocos';

const casas = [1, 1, 0, 0, 0, 1, 0, 1, 1, 0], pontos = empacotar(casas);
const b: BlocoFolhas = { tipo: 'folhas', id: 'b1', composicao: 'capitulo', semente: 7, topo: 0.4, desenho: { largura: 4.6, altura: 2, pontos }, moldura: { x: 0, y: 0, largura: 210, altura: 297, alturaAutomatica: false } };
it('guarda e devolve os mesmos pontos', () => {
  expect([...desempacotar(pontos, 10)]).toEqual(casas);
});
it('junta pontos vizinhos em um traço por linha', () => {
  const svg = folhasEmSvg(b);
  expect(svg).toContain('viewBox="0 0 4.6 2"');
  expect(svg).toContain('d="M0 0.4h1.8M0 1.4h0.8M2 1.4h1.8"');
  expect(svg).toContain('stroke-dasharray="0.8 0.2"');
});
it('a cor não escapa do atributo, e sem desenho não há imagem', () => {
  expect(folhasEmSvg({ ...b, estilo: { cor: 'red"><script>' } })).not.toContain('<script');
  expect(enderecoDasFolhas({ ...b, desenho: undefined })).toBe('');
});
it('o validador recusa pontos que não cabem na medida, e tira as folhas de página em fluxo', () => {
  const p = (bloco: unknown, modo = 'livre') => validarProjeto({ formato: 'rdarter/projeto', versao: 2, titulo: '', pagina: PAGINA_PADRAO, secoes: [{ id: 's1', modo, blocos: [bloco] }] });
  expect(p(b).ok).toBe(true);
  expect(p({ ...b, desenho: { ...b.desenho, altura: 200 } }).ok).toBe(false);
  expect(p({ ...b, desenho: { ...b.desenho, pontos: '"><' } }).ok).toBe(false);
  expect(p({ ...b, semente: -1 }).ok).toBe(false);
  const fluxo = p(b, 'fluxo');
  expect(fluxo.ok && [fluxo.projeto.secoes[0]!.blocos.length, fluxo.avisos.length]).toEqual([0, 1]);
});
