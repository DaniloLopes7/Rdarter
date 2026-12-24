// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { lerPropriedade } from '../../nucleo/elemento';
import { PECAS } from '../../nucleo/pecas';
import { usarInterface } from '../../editor/estado/interface';
import { acrescentarPeca, ajustarAltura, alinharSelecao, comPecaEm, deslocarPecas, duplicarSelecao, excluirPecas, mudarMedidaDaPeca, paraCamadaDoQuadro, pecasDoQuadro, pecasSelecionadas, posicionarLivremente, selecionarPecas, seletorEmEdicao, usarQuadro } from '../../editor/estado/quadro';
import { desfazerRascunho, mudarRascunho, porRascunho, RASCUNHO_VAZIO, usarRascunho } from '../../editor/estado/rascunho';

const ler = () => usarRascunho.getState(), css = (nome: string, classe: string) => lerPropriedade(ler().rascunho.css, nome, '.' + classe);
const classes = () => pecasDoQuadro(ler().rascunho).map(p => p.classe), peca = (nome: string) => PECAS.find(p => p.nome === nome)!;
const naTela = (...caixas: [number, number, number, number][]) => usarQuadro.setState({ naTela: { escala: 1, esquerda: 0, topo: 0, largura: 640, altura: 200, caixas: caixas.map(([x, y, largura, altura]) => ({ x, y, largura, altura })) } });
beforeEach(() => { porRascunho(RASCUNHO_VAZIO); naTela([24, 20, 420, 31], [24, 60, 420, 23]); });

it('o elemento novo já nasce um quadro com título e texto', () => {
  expect(classes()).toEqual(['titulo', 'paragrafo']);
  expect(ler().rascunho.exemplo).toMatchObject({ titulo: 'Título' });
});
it('a peça clicada entra abaixo da última, já selecionada', () => {
  acrescentarPeca(peca('Tabela'));
  expect(classes()).toEqual(['titulo', 'paragrafo', 'tabela']);
  expect(css('margin', 'tabela')).toBe('95px 0 20px 24px');
  expect(ler().pecas).toEqual(['tabela']);
});
it('com o CSS pela metade ou com um segundo código, avisa e não muda nada', () => {
  acrescentarPeca(peca('Código R')); const antes = ler().rascunho;
  acrescentarPeca(peca('Código R'));
  expect(ler().rascunho).toBe(antes); expect(usarInterface.getState().aviso?.texto).toMatch(/um código R só/);
  mudarRascunho({ css: '.a {' }); const quebrado = ler().rascunho;
  acrescentarPeca(peca('Título')); expect(ler().rascunho).toBe(quebrado);
});
describe('seleção', () => {
  it('setas seguidas são um passo do desfazer e a peça não some do quadro', () => {
    selecionarPecas(['titulo']);
    deslocarPecas(1, 0); naTela([25, 20, 420, 31], [24, 60, 420, 23]); deslocarPecas(1, 0);
    expect(css('margin', 'titulo')).toBe('20px 0 0 26px');
    desfazerRascunho(); expect(css('margin', 'titulo')).toBe('20px 0 0 24px');
    naTela([24, 20, 420, 31], [24, 60, 420, 23]); deslocarPecas(5000, -5000, 'longe');
    expect(css('margin', 'titulo')).toBe('-21px 0 0 630px');
  });
  it('excluir, desfazer e a seleção que sobra', () => {
    selecionarPecas(['titulo', 'paragrafo']); excluirPecas();
    expect(classes()).toEqual([]); expect(usarInterface.getState().aviso?.botao).toBe('Desfazer');
    desfazerRascunho(); expect(classes()).toEqual(['titulo', 'paragrafo']); expect(pecasSelecionadas(ler())).toEqual([]);
  });
  it('duplicar seleciona a cópia', () => {
    selecionarPecas(['titulo']); duplicarSelecao();
    expect(ler().pecas).toEqual(['titulo-2']); expect(css('margin', 'titulo-2')).toBe('36px 0 0 40px');
  });
  it('peça escrita à mão ganha classe na primeira mudança e continua selecionada', () => {
    mudarRascunho({ html: '<div class="quadro" data-quadro><p>a</p></div>' }); naTela([5, 5, 50, 20]);
    selecionarPecas(['#0']); deslocarPecas(1, 1);
    expect(ler().pecas).toEqual(['peca']); expect(css('margin', 'peca')).toBe('6px 0 0 6px');
  });
  it('tamanho, alinhamento e camada', () => {
    selecionarPecas(['titulo']); mudarMedidaDaPeca({ largura: 200 }, 'largura');
    expect(css('width', 'titulo')).toBe('200px'); expect(css('min-height', 'titulo')).toBeNull();
    alinharSelecao('direita'); expect(css('margin', 'titulo')).toBe('20px 0 0 220px');
    paraCamadaDoQuadro('frente'); expect(classes()).toEqual(['paragrafo', 'titulo']);
  });
});
it('os controles de aparência seguem a seleção', () => {
  expect(seletorEmEdicao(ler())).toBe('.quadro');
  selecionarPecas(['titulo']); expect(seletorEmEdicao(ler())).toBe('.titulo');
  selecionarPecas(['titulo', 'paragrafo']); expect(seletorEmEdicao(ler())).toBe('.quadro');
  mudarRascunho({ html: '<b>a</b>' }); expect(seletorEmEdicao(ler())).toBeUndefined();
});
it('a altura do quadro se ajusta à última peça', () => { ajustarAltura(); expect(css('min-height', 'quadro')).toBe('103px'); });
it('soltar em um elemento em fluxo guarda o que ele tinha como uma peça', () => {
  mudarRascunho({ html: '<div class="antigo">oi</div>', css: '.antigo { color: red; }' });
  const { desenho } = comPecaEm(ler().rascunho, peca('Título'), { x: 50, y: 60 }, 120);
  expect(desenho.html).toMatch(/data-quadro>\s*<div class="antigo">oi<\/div>\s*<h3 class="titulo">/);
  posicionarLivremente(120); expect(classes()).toEqual(['antigo']);
  desfazerRascunho(); expect(ler().rascunho.html).toBe('<div class="antigo">oi</div>');
});
