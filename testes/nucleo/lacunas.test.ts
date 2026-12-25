import { describe, expect, it } from 'vitest';
import { lacunasDaPagina, lerLacunas, preencherLacunas } from '../../nucleo/lacunas';
import { larguraDoTexto, quebrar } from '../../nucleo/medir-letra';
import { MODELOS_NOVOS } from '../../nucleo/modelos/novos';
import { escapar } from '../../nucleo/elemento';
import type { Bloco, Secao } from '../../nucleo/tipos';

const PAGINAS = MODELOS_NOVOS.flatMap((m) => m.criar().secoes.map((s, i) => ({ nome: `${m.chave}/${i + 1}`, s, i })));
const pagina = (nome: string): Secao => PAGINAS.find((p) => p.nome === nome)!.s;
const chaveDe = (s: Secao, trecho: string) => Object.entries(lerLacunas(s, 1)).find(([, v]) => v.includes(trecho))![0];
const bloco = (s: Secao, trecho: string) => s.blocos.find((b) => JSON.stringify(b).includes(trecho)) as Extract<Bloco, { tipo: 'texto' }>;

describe('medida das letras', () => {
  it('separa letra estreita de larga e aplica o espaçamento', () => {
    const e = { fonte: 'Inter', tamanho: 100 };
    expect(larguraDoTexto('iiii', e)).toBeLessThan(larguraDoTexto('mmmm', e) / 3);
    expect(larguraDoTexto('São', e)).toBe(larguraDoTexto('Sao', e));
    expect(larguraDoTexto('abcd', { ...e, espacamento: -0.06 })).toBeCloseTo(larguraDoTexto('abcd', e) - 4 * 6 * 0.2646, 1);
  });
  it('quebra como a página: por palavra, e respeita as linhas de quem escreveu', () => {
    expect(quebrar('um dois três', 1000, { fonte: 'Inter', tamanho: 12 })).toEqual(['um dois três']);
    expect(quebrar('um\ndois', 1000, { fonte: 'Inter', tamanho: 12 })).toEqual(['um', 'dois']);
    expect(quebrar('palavra palavra palavra', 16, { fonte: 'Inter', tamanho: 12 })).toHaveLength(3);
  });
});

describe('lacunas', () => {
  it.each(PAGINAS)('$nome: ler e devolver dá a mesma página, e o próprio exemplo cabe', ({ s, i }) => {
    const lidas = lerLacunas(s, i), igual = preencherLacunas(s, lidas, i);
    expect(igual.secao).toEqual(s);
    expect(igual.avisos).toEqual([]);
    expect(igual.doExemplo).toEqual([]);
    for (const l of lacunasDaPagina(s, i)) if (l.tipo === 'texto' || l.tipo === 'titulo') {
      // Uma letra trocada passa pela conta do espaço, sem mudar o tamanho de nada.
      const r = preencherLacunas(s, { [l.chave]: l.exemplo.replace(/[aeo]/, 'e') + '' }, i);
      expect(r.avisos, `${l.chave}: ${l.exemplo}`).toEqual([]);
      expect(r.secao.blocos.map((b) => b.estilo?.tamanho), `${l.chave}: ${l.exemplo}`).toEqual(s.blocos.map((b) => b.estilo?.tamanho));
      expect(l.cabem, `${l.chave}: ${l.exemplo}`).toBeGreaterThanOrEqual(Math.floor(l.exemplo.length * 0.8));
    }
  });
  it('o número da página não é lacuna, e acompanha o lugar novo', () => {
    const s = pagina('proposta/2');
    expect(Object.values(lerLacunas(s, 1))).not.toContain('2');
    const { secao } = preencherLacunas(s, {}, 1, 6);
    expect(secao.blocos.filter((b) => b.tipo === 'texto' && b.html === '<p>7</p>')).toHaveLength(1);
  });
  it('os algarismos que numeram os cartões também não são lacuna', () => {
    expect(Object.values(lerLacunas(pagina('proposta/2'), 1)).filter((v) => /^0?\d$/.test(v))).toEqual([]);
    expect(Object.values(lerLacunas(pagina('vagas/2'), 1)).filter((v) => /^0?\d$/.test(v))).toEqual([]);
  });
  it('diz o que ficou do exemplo', () => {
    const s = pagina('proposta/1'), [primeira, ...resto] = Object.keys(lerLacunas(s, 0)).filter((k) => !k.startsWith('foto'));
    expect(preencherLacunas(s, { [primeira!]: 'Sul Projetos' }, 0).doExemplo).toEqual(resto);
  });
  it('um título comprido encolhe para caber, e um texto comprido demais avisa quantas letras cabem', () => {
    const s = pagina('proposta/2'), t = chaveDe(s, 'O que\npropomos'), c = chaveDe(s, 'Cortamos conferências');
    const maior = preencherLacunas(s, { [t]: 'O que vamos\nentregar a vocês' }, 1);
    expect(maior.avisos).toEqual([]);
    const tamanho = bloco(maior.secao, 'entregar a vocês').estilo!.tamanho!;
    expect(tamanho).toBeLessThan(96);
    expect(tamanho).toBeGreaterThan(48);
    const longo = preencherLacunas(s, { [c]: 'Uma frase muito comprida que não cabe neste cartão. '.repeat(6) }, 1);
    expect(longo.avisos).toHaveLength(1);
    expect(longo.avisos[0]).toMatch(new RegExp(`^${c}: .*cabem cerca de \\d+ letras`));
  });
  it('a barra entre espaços quebra a linha onde o exemplo quebrava, e fica como está nos outros textos', () => {
    const vendas = MODELOS_NOVOS.find((m) => m.chave === 'vendas')!.criar().secoes[0]!, { secao } = preencherLacunas(vendas, { t6: 'do plano / em maio', t2: 'Leitura / 2026' });
    expect(lerLacunas(secao)).toMatchObject({ t6: 'do plano\nem maio', t2: 'Leitura / 2026' });
  });
  it('texto vazio some da página, e as chaves das outras partes não mudam de dono', () => {
    for (const { s, i } of PAGINAS) {
      const antes = lerLacunas(s, i), textos = Object.keys(antes).filter((k) => /^t\d/.test(k)), tirados = textos.filter((_, n) => n % 3 === 1), { secao } = preencherLacunas(s, Object.fromEntries(tirados.map((k) => [k, ''])), i), depois = lerLacunas(secao, i);
      expect(Object.keys(depois)).toEqual(Object.keys(antes));
      for (const k of textos) expect(depois[k], k).toBe(tirados.includes(k) ? '' : antes[k]);
    }
  });
  it('uma etiqueta sem texto não deixa a pílula vazia, e o que foi apagado pode voltar', () => {
    const s = pagina('proposta/2'), t = chaveDe(s, '4 etapas'), sem = preencherLacunas(s, { [t]: '' }, 1);
    expect(sem.secao.blocos.filter((b) => b.tipo === 'elemento')).toHaveLength(s.blocos.filter((b) => b.tipo === 'elemento').length - 1);
    expect(sem.doExemplo).not.toContain(t);
    expect(lerLacunas(preencherLacunas(sem.secao, { [t]: '5 etapas' }, 1).secao, 1)[t]).toBe('5 etapas');
  });
  it('um texto curto não diminui o espaço: depois dele ainda cabe o do tamanho do exemplo', () => {
    const s = pagina('proposta/1'), exemplo = lerLacunas(s).t6!, curto = preencherLacunas(s, { t6: 'Pedidos' }).secao;
    expect(preencherLacunas(curto, { t6: exemplo }).avisos).toEqual([]);
  });
  it('recusa uma chave que não existe e mostra as que existem', () => {
    expect(() => preencherLacunas(pagina('proposta/2'), { t99: 'x' }, 1)).toThrow(/t99.*t1 \(Norte Consultoria\), t2 \(/s);
  });
  it('o texto da pessoa não vira HTML nem escapa do código R', () => {
    const s = pagina('proposta/2'), t = chaveDe(s, 'Cortamos conferências');
    const nova = preencherLacunas(s, { [t]: 'a < b & <b>c</b>' }, 1).secao, html = '<p>' + escapar('a < b & <b>c</b>') + '</p>';
    expect(nova.blocos.some((b) => b.tipo === 'texto' && b.html === html)).toBe(true);
    expect(lerLacunas(nova, 1)[t]).toBe('a < b & <b>c</b>');
  });
  describe('dados do gráfico', () => {
    const { s, i, lista } = PAGINAS.map((p) => ({ ...p, lista: lacunasDaPagina(p.s, p.i) })).find((p) => p.lista.some((l) => l.tipo === 'numeros' && l.quantos! > 2) && p.lista.some((l) => l.tipo === 'nomes' && l.quantos! > 2))!;
    const n = lista.find((l) => l.tipo === 'numeros' && l.quantos! > 2)!, t = lista.find((l) => l.tipo === 'nomes' && l.quantos! > 2)!;
    const r = (v: Record<string, unknown>) => preencherLacunas(s, v, i).secao.blocos.map((b) => (b.tipo === 'codigo' ? b.r : '')).join('\n');
    const numeros = Array.from({ length: n.quantos! }, (_, k) => k + 1.5);
    it('aceita lista, c(…) e texto com vírgulas', () => {
      const certo = `<- c(${numeros.join(',')})`;
      for (const v of [numeros, `c(${numeros.join(', ')})`, numeros.join(', '), `[${numeros}]`]) expect(r({ [n.chave]: v })).toContain(certo);
    });
    it('aspas e barras de um nome não quebram o código', () => {
      const nomes = Array.from({ length: t.quantos! }, (_, k) => (k ? 'x' + k : 'a"b\\c'));
      expect(r({ [t.chave]: nomes })).toContain('c("a\\"b\\\\c","x1"');
    });
    it('quantidade errada ou palavra no lugar de número: diz qual variável e quantos valores', () => {
      expect(() => r({ [n.chave]: [1] })).toThrow(new RegExp(`${n.chave.replace('.', '\\.')}.*${n.quantos}`));
      expect(() => r({ [n.chave]: numeros.map(() => 'muito') })).toThrow(/número/);
    });
  });
  it('tabela: linhas com barras, e o número de colunas não muda', () => {
    const { s, i } = PAGINAS.find((p) => p.s.blocos.some((b) => b.tipo === 'tabela'))!, original = lerLacunas(s, i).tabela1!, linhas = original.split('\n');
    const nova = [linhas[0], linhas[1]!.replace(/^[^|]+/, 'Linha nova ')].join('\n');
    const t = preencherLacunas(s, { tabela1: nova }, i).secao.blocos.find((b) => b.tipo === 'tabela')!;
    expect(t.tipo === 'tabela' && t.linhas).toHaveLength(2);
    expect(t.tipo === 'tabela' && t.linhas[1]![0]).toBe('Linha nova');
    expect(() => preencherLacunas(s, { tabela1: 'só uma coluna' }, i)).toThrow(/tabela1.*colunas/);
  });
  it('foto: troca por outra do app, com a descrição dela', () => {
    const s = pagina('proposta/1'), nova = preencherLacunas(s, { foto1: 'costa-terra' }, 0).secao.blocos.find((b) => b.tipo === 'imagem')!;
    expect(nova).toMatchObject({ arquivo: 'imagens/app-costa-terra.jpg', descricao: expect.stringMatching(/farol/i) });
    expect(preencherLacunas(s, { foto1: 'imagens/minha.png' }, 0).secao.blocos.find((b) => b.tipo === 'imagem')).toMatchObject({ arquivo: 'imagens/minha.png' });
    expect(() => preencherLacunas(s, { foto1: 'gato' }, 0)).toThrow(/gato.*aneis-claros/s);
  });
});
