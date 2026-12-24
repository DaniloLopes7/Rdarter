import { describe, expect, it } from 'vitest';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { aplicarEdicoes, type Edicao } from '../../nucleo/edicoes';
import type { Elemento, ElementoHtml, Projeto } from '../../nucleo/tipos';

const doc = (): Projeto => ({
  formato: 'rdarter/projeto', versao: 2, titulo: 'Notas', pagina: PAGINA_PADRAO, secoes: [
    { id: 's1', modo: 'fluxo', blocos: [{ tipo: 'texto', id: 'b1', html: '<p>Um</p>', estilo: { tamanho: 20, negrito: true } }, { tipo: 'codigo', id: 'b2', r: '1' }] },
    { id: 's2', modo: 'livre', blocos: [{ tipo: 'texto', id: 'b3', html: '<p>Livre</p>', moldura: { x: 10, y: 10, largura: 50, altura: 20, alturaAutomatica: true } }] },
  ],
});
const caixa: ElementoHtml = { formato: 'rdarter/elemento', versao: 2, tipo: 'html', nome: 'terminal', rotulo: 'Terminal', html: '<div><b>{{titulo}}</b>{{codigo_r}}</div>', css: '', campos: ['titulo', 'codigo_r'], exemplo: { titulo: 'R', codigo_r: '1 + 1' } };
const elementos: Elemento[] = [
  caixa, { ...caixa, nome: 'cartao', html: '<div>{{valor}}</div>', campos: ['valor'], exemplo: { valor: '1' } },
  { formato: 'rdarter/elemento', versao: 2, tipo: 'funcao', nome: 'de-fora', rotulo: 'De fora', icone: 'grafico', r: 'f <- function() 1', conferir: true },
];
const fazer = (...e: Edicao[]) => aplicarEdicoes(doc(), e, elementos);
const ids = (p: Projeto) => p.secoes.map(s => s.blocos.map(b => b.id).join(' '));

describe('edições em lote', () => {
  it('insere, move e remove no lugar pedido, e devolve os ids novos', () => {
    const r = fazer(
      { acao: 'inserir_bloco', bloco: { tipo: 'texto', html: '<p>Fim</p>' }, secao: 's1' },
      { acao: 'inserir_bloco', bloco: { tipo: 'codigo', r: 'x <- 2', id: 'b1' }, antes_de: 'b1' },
      { acao: 'mover_bloco', id: 'b2', antes_de: 'b1' },
      { acao: 'remover_bloco', id: 'b1' },
    );
    expect(r.novos).toEqual(['b4', 'b5']);
    expect(ids(r.projeto)).toEqual(['b5 b2 b4', 'b3']);
  });
  it('nunca reaproveita um id, nem de um bloco removido antes', () => {
    const r = aplicarEdicoes(doc(), [{ acao: 'remover_bloco', id: 'b3' }, { acao: 'inserir_bloco', bloco: { tipo: 'texto', html: '' } }, { acao: 'inserir_secao' }], [], ['b4', 's3']);
    expect(r.novos).toEqual(['b5', 's4']);
  });
  it('mudar o estilo soma, null tira, e o resto fica', () => {
    const { projeto } = fazer({ acao: 'mudar_bloco', id: 'b1', mudancas: { estilo: { cor: '#ff0000', negrito: null } } });
    expect(projeto.secoes[0]!.blocos[0]).toEqual({ tipo: 'texto', id: 'b1', html: '<p>Um</p>', estilo: { tamanho: 20, cor: '#ff0000' } });
    expect(() => fazer({ acao: 'mudar_bloco', id: 'b1', mudancas: { tipo: 'codigo' } })).toThrow('não mudam');
  });
  it('põe elementos e caixas de código, e recusa um campo que não existe', () => {
    const { projeto } = fazer(
      { acao: 'inserir_elemento', nome: 'cartao', campos: { valor: 42 }, bloco: { largura: 'meia' }, secao: 's1' },
      { acao: 'inserir_elemento', nome: 'terminal', campos: { titulo: 'Média', codigo_r: 'mean(1:3)' }, bloco: { executar: false }, secao: 's1' },
      { acao: 'mudar_bloco', id: 'b5', mudancas: { campos: { titulo: 'Outra' } } },
    );
    expect(projeto.secoes[0]!.blocos.slice(2)).toMatchObject([
      { tipo: 'elemento', id: 'b4', modelo: 'cartao', campos: { valor: '42' }, largura: 'meia' },
      { tipo: 'codigo', id: 'b5', r: 'mean(1:3)', executar: false, caixa: { modelo: 'terminal', campos: { titulo: 'Outra' } } },
    ]);
    expect(() => fazer({ acao: 'inserir_elemento', nome: 'cartao', campos: { preco: '1' } })).toThrow('não tem o campo preco. Ele tem: valor.');
    expect(() => fazer({ acao: 'inserir_elemento', nome: 'nada' })).toThrow('Há: terminal, cartao');
  });
  it('um item que a pessoa ainda não conferiu não entra', () => {
    expect(() => fazer({ acao: 'inserir_elemento', nome: 'de-fora' })).toThrow('ainda não viu o código');
  });
  it('em seção livre ganha posição, e a forma só entra nela', () => {
    const { projeto } = fazer({ acao: 'inserir_bloco', bloco: { tipo: 'forma', forma: 'oval' }, secao: 's2' });
    expect(projeto.secoes[1]!.blocos[1]).toMatchObject({ tipo: 'forma', moldura: { largura: expect.any(Number) } });
    expect(() => fazer({ acao: 'inserir_bloco', bloco: { tipo: 'forma', forma: 'oval' }, secao: 's1' })).toThrow('só entra em seção livre');
  });
  it('muda o papel, a seção e o título', () => {
    const { projeto } = fazer({ acao: 'mudar_documento', titulo: 'Novo', pagina: { tamanho: 'A5', rodape: { data: true } } }, { acao: 'mudar_secao', id: 's2', mudancas: { fundo: '#eeeeee' } }, { acao: 'remover_secao', id: 's1' });
    expect(projeto).toMatchObject({ titulo: 'Novo', pagina: { tamanho: 'A5', rodape: { numero: true, data: true } }, secoes: [{ id: 's2', fundo: '#eeeeee' }] });
    expect(projeto.secoes[0]!.blocos[0]!.moldura!.x).toBeLessThan(10);
    expect(() => fazer({ acao: 'mudar_documento', pagina: { tamanho: 'B9' } })).toThrow('Confira o papel');
  });
  it('tudo ou nada: diz qual pedido falhou e não toca no documento', () => {
    const antes = doc(), copia = structuredClone(antes);
    expect(() => aplicarEdicoes(antes, [{ acao: 'remover_bloco', id: 'b1' }, { acao: 'mudar_bloco', id: 'b2', mudancas: { r: 5 } }], [])).toThrow(/^Edição 2 de 2 \(mudar_bloco\): Confira os dados do bloco b2\. Nada foi gravado\.$/);
    expect(antes).toEqual(copia);
    expect(() => fazer({ acao: 'remover_bloco', id: 'zz' })).toThrow('Não há bloco zz');
    expect(() => fazer({ acao: 'inserir_bloco', bloco: { tipo: 'texto', html: '<p>a</p>' }, camada: 2 } as unknown as Edicao)).toThrow('camada não fica ao lado de acao. Ponha dentro de bloco.');
    expect(() => fazer({ acao: 'mudar_bloco', id: 'b1', estilo: {}, moldura: {} } as unknown as Edicao)).toThrow('estilo, moldura não ficam ao lado de acao. Ponha dentro de mudancas.');
    expect(() => fazer({ acao: 'remover_secao', id: 's1', fundo: '#fff' } as unknown as Edicao)).toThrow('fundo não fica ao lado de acao. Aqui só cabe id.');
    expect(() => fazer({ acao: 'explodir' } as unknown as Edicao)).toThrow('Não conheço a ação explodir');
  });
});
