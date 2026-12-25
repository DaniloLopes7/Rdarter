import { describe, expect, it } from 'vitest';
import { CLIMAS, climaDoAssunto, tonsDaPagina, type NomeDeClima } from '../../nucleo/climas';
import { comporPagina, type PaginaPedida, type Parte } from '../../nucleo/compor';
import { contraste } from '../../nucleo/cor';
import { conferirGrafico, codigoDoGrafico, DESENHOS, type PedidoDeGrafico } from '../../nucleo/graficos-prontos';
import { larguraDoTexto, MM_POR_PX, quebrar } from '../../nucleo/medir-letra';
import { fundoDoTexto } from '../../nucleo/recolorir';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { PAGINA_PADRAO } from '../../nucleo/blocos';

const EM_PE = { largura: 210, altura: 297 }, DEITADA = { largura: 297, altura: 210 }, nomes = Object.keys(CLIMAS) as NomeDeClima[];
const PARTES: Record<string, Parte> = {
  numero: { tipo: 'numero', valor: '−52%', texto: 'no tempo de espera, em seis meses' },
  numero2: { tipo: 'numero', valor: 'R$ 1.284.500', texto: 'economizados no ano' },
  grafico: { tipo: 'grafico', titulo: 'Espera por mês', desenho: 'colunas', nomes: ['jan', 'fev', 'mar', 'abr'], valores: [42, 38, 27, 20], depois: ' min' },
  texto: { tipo: 'texto', titulo: 'O que mudou', texto: 'Cada pedido passava por onze pessoas. Quatro delas só conferiam o que a anterior já tinha conferido. Agora são cinco, e quem abre o pedido acompanha até a entrega.' },
  lista: { tipo: 'lista', titulo: 'Próximos passos', itens: ['Abrir a segunda filial | março', 'Treinar 40 pessoas | abril', 'Rever o contrato | maio'] },
  tabela: { tipo: 'tabela', titulo: 'Por filial', linhas: ['Filial | Pedidos | Prazo', 'Norte | 1.240 | 6 dias', 'Sul | 980 | 7 dias', 'Total | 2.220 | 6 dias'] },
  etapas: { tipo: 'etapas', itens: ['Ouvir | Sessenta pedidos acompanhados do começo ao fim.', 'Cortar | Saem as conferências repetidas.', 'Treinar | Uma filial por vez, com a equipe atual.'] },
  citacao: { tipo: 'citacao', texto: 'Eu passei a saber em que dia o pedido chega. Antes eu ligava.', autor: 'Gerente da loja Sul' },
  foto: { tipo: 'foto', nome: 'fachada-vidro' },
  arte: { tipo: 'foto' },
  assinatura: { tipo: 'assinatura', itens: ['Pela Norte Consultoria', 'Pela Cooperativa Raiz'] },
};
const pagina = (clima: string, ...chaves: string[]): PaginaPedida => ({ clima, partes: [{ tipo: 'titulo', texto: 'A fila caiu pela metade' }, ...chaves.map((c) => PARTES[c]!)] });
const COMBINACOES = [['arte'], ['grafico'], ['numero', 'numero2'], ['texto', 'grafico', 'numero'], ['grafico', 'numero', 'numero2', 'citacao'], ['tabela', 'numero', 'texto'], ['etapas', 'foto', 'numero'], ['lista', 'citacao'], ['foto', 'texto', 'numero', 'numero2'], ['assinatura', 'lista', 'foto'], ['grafico', 'grafico', 'numero', 'texto', 'lista'], ['numero', 'numero2', 'numero', 'numero2', 'numero'], ['texto'], ['tabela', 'grafico'], []];
const projeto = (blocos: Bloco[], deitada = false): Projeto => ({ formato: 'rdarter/projeto', versao: 2, titulo: 't', pagina: { ...PAGINA_PADRAO, orientacao: deitada ? 'paisagem' : 'retrato' }, secoes: [{ id: 's1', modo: 'livre', rodape: false, blocos }] });

/** Altura de verdade de um texto, pela mesma conta que o resto do núcleo usa. */
const altura = (b: Bloco) => (b.tipo === 'texto' ? quebrar(b.html.replace(/^<p>|<\/p>$/g, '').replaceAll('<br>', '\n').replace(/&#\d+;/g, "'"), b.moldura!.largura + 0.3, b.estilo ?? {}).length * b.estilo!.tamanho! * b.estilo!.entrelinha! * MM_POR_PX : b.moldura!.altura);
function defeitos(blocos: Bloco[], folha: typeof EM_PE) {
  const ruins: string[] = [], textos = blocos.filter((b) => b.tipo === 'texto');
  for (const b of blocos) {
    const m = b.moldura!, h = altura(b), nome = `${b.tipo} ${JSON.stringify('html' in b ? b.html : b.id).slice(0, 40)}`;
    if (m.x < -3 || m.y < 0 || m.x + m.largura > folha.largura + 0.2 || m.y + h > folha.altura + 0.2) ruins.push(`fora da folha: ${nome}`);
    if (b.tipo !== 'texto') continue;
    const fundo = fundoDoTexto(b, blocos), razao = fundo ? contraste(b.estilo!.cor!, fundo) : 21;
    if (razao < (b.estilo!.tamanho! >= 24 ? 2.95 : 4.45)) ruins.push(`contraste ${razao.toFixed(1)}: ${nome}`);
    for (const o of textos) if (o !== b && blocos.indexOf(o) > blocos.indexOf(b)) { const q = o.moldura!, dx = Math.min(m.x + m.largura, q.x + q.largura) - Math.max(m.x, q.x), dy = Math.min(m.y + h, q.y + altura(o)) - Math.max(m.y, q.y); if (dx > 0.5 && dy > 0.8) ruins.push(`um sobre o outro: ${nome} e ${JSON.stringify((o as { html: string }).html).slice(0, 40)}`); }
  }
  return ruins;
}

describe.each(nomes)('clima %s', (clima) => {
  it.each(COMBINACOES.map((c) => [c.join(' + ') || 'só o título', c] as const))('%s: cabe na folha, sem sobrepor, e se lê', (_, chaves) => {
    for (const folha of [EM_PE, DEITADA]) for (const fundo of ['papel', 'escuro', 'destaque'] as const) {
      const r = comporPagina({ ...pagina(clima, ...chaves), fundo }, folha);
      expect(r.sobraram, `${folha.largura} ${fundo}`).toEqual([]);
      expect(defeitos(r.blocos, folha), `${folha.largura} ${fundo}`).toEqual([]);
      expect(validarProjeto(projeto(r.blocos.map((b, i) => ({ ...b, id: 'b' + i })), folha === DEITADA))).toMatchObject({ ok: true, avisos: [] });
      // A página fecha: o último cartão chega à margem de baixo.
      if (chaves.length) expect(Math.max(...r.blocos.slice(1).map((b) => b.moldura!.y + altura(b))), `${folha.largura} ${fundo}`).toBeGreaterThan(folha.altura - 22);
    }
  });
  it.each(['#ffff00', '#0a0a0a', '#ffffff', '#7a3df0', '#c2410c'])('com a cor %s, tudo continua legível', (cor) => {
    const r = comporPagina({ ...pagina(clima, 'grafico', 'numero', 'texto', 'citacao'), cor }, EM_PE);
    expect(defeitos(r.blocos, EM_PE)).toEqual([]);
  });
});
it('partes demais: guarda o que cabe e devolve o resto, na ordem', () => {
  const muitas = Array.from({ length: 8 }, (_, i): Parte => ({ ...PARTES.tabela!, titulo: 'Tabela ' + i } as Parte)), r = comporPagina({ clima: 'painel', partes: [{ tipo: 'titulo', texto: 'Tabelas' }, ...muitas] }, EM_PE);
  expect(r.sobraram.length).toBeGreaterThan(0);
  expect(r.sobraram).toEqual(muitas.slice(-r.sobraram.length));
  expect(defeitos(r.blocos, EM_PE)).toEqual([]);
});
it('um valor com espaço nunca quebra em duas linhas', () => {
  for (const clima of nomes) for (const folha of [EM_PE, DEITADA]) {
    const { blocos } = comporPagina({ clima, partes: [{ tipo: 'titulo', texto: 'A fila caiu' }, PARTES.arte!, { tipo: 'numero', valor: '18 mil', texto: 'consultas' }, PARTES.numero!] }, folha), b = blocos.find((x) => x.tipo === 'texto' && /18.mil/i.test(x.html));
    if (b?.tipo === 'texto') expect(quebrar(b.html.slice(3, -4), b.moldura!.largura, b.estilo!), clima).toHaveLength(1);
  }
});
it('itens em objeto ou em lista valem o mesmo que o texto com barra', () => {
  const com = (itens: unknown[]) => JSON.stringify(comporPagina({ clima: 'calmo', partes: [{ tipo: 'lista', titulo: 'Prazos', itens: itens as string[] }] }, EM_PE).blocos);
  const certo = com(['Edital | agosto', 'Fila | setembro']);
  expect(com([{ nome: 'Edital', valor: 'agosto' }, { nome: 'Fila', valor: 'setembro' }])).toBe(certo);
  expect(com([['Edital', 'agosto'], ['Fila', 'setembro']])).toBe(certo);
});
describe('uma página com pouca coisa', () => {
  const fotos = (p: PaginaPedida, folha = EM_PE, numero = 1) => comporPagina(p, folha, { numero }).blocos.filter((b) => b.tipo === 'imagem').length;
  it('ganha uma foto da cor do documento, em vez de cartões vazios', () => {
    for (const clima of nomes) for (const folha of [EM_PE, DEITADA]) for (const chaves of [['numero', 'numero2'], ['etapas'], ['texto']]) expect(fotos(pagina(clima, ...chaves), folha), `${clima} ${folha.largura} ${chaves.join()}`).toBe(1);
    expect(fotos(pagina('calmo', 'tabela'), EM_PE, 3)).toBe(1);
  });
  it('não ganha outra quando já tem foto, gráfico ou o bastante para encher a folha', () => {
    expect(fotos(pagina('calmo', 'foto', 'numero'))).toBe(1);
    expect(fotos(pagina('calmo', 'grafico', 'numero'))).toBe(0);
    expect(fotos(pagina('calmo', 'numero', 'texto', 'lista', 'etapas', 'tabela'))).toBe(0);
    expect(fotos(pagina('calmo'))).toBe(0);
  });
  it('a foto que entra não tira nada da página', () => {
    for (const clima of nomes) expect(comporPagina(pagina(clima, 'numero', 'texto', 'etapas'), EM_PE).sobraram).toEqual([]);
  });
});
describe('o que uma IA pequena errou de verdade', () => {
  it('lista com explicação comprida: nenhuma linha passa por cima do texto', () => {
    const lista: Parte = { tipo: 'lista', titulo: 'O que fazer', itens: ['Levar o lixo de volta | Todo lixo sai com você.', 'Não alimentar os quatis | Eles não devem receber comida de ninguém.', 'Cachorro não entra | Animais de estimação ficam fora.', 'Fogueira | proibida'] };
    for (const clima of nomes) for (const folha of [EM_PE, DEITADA]) for (const resto of [[], [PARTES.foto!], [PARTES.grafico!, PARTES.numero!]]) {
      const { blocos } = comporPagina({ clima, partes: [{ tipo: 'titulo', texto: 'Regras do parque' }, ...resto, lista] }, folha), textos = blocos.filter((b) => b.tipo === 'texto'), fios = blocos.filter((b) => b.tipo === 'forma' && b.moldura!.altura < 1);
      expect(defeitos(blocos, folha), `${clima} ${folha.largura}`).toEqual([]);
      for (const f of fios) for (const q of textos) { const a = f.moldura!, m = q.moldura!; expect(a.y > m.y + 0.6 && a.y < m.y + altura(q) - 0.6 && a.x < m.x + m.largura - 0.5 && a.x + a.largura > m.x + 0.5, `${clima} ${folha.largura}: fio em ${a.y} sobre ${JSON.stringify((q as { html: string }).html)}`).toBe(false); }
    }
  });
  it('o título não deixa uma palavra curta sozinha em uma linha', () => {
    for (const clima of nomes) for (const texto of ['Em emergência, vá ao posto', 'A fila caiu pela metade']) {
      const { blocos } = comporPagina({ clima, partes: [{ tipo: 'titulo', texto }, PARTES.foto!, PARTES.numero!] }, EM_PE), t = blocos.filter((b) => b.tipo === 'texto').sort((a, b) => b.estilo!.tamanho! - a.estilo!.tamanho!)[0]!, linhas = (t as { html: string }).html.replace(/<\/?p>/g, '').split('<br>');
      expect(Math.min(...linhas.map((l) => l.length)), `${clima}: ${linhas.join(' / ')}`).toBeGreaterThan(3);
    }
  });
  it('valores em pares, um par para cada nome, valem o mesmo que duas listas', () => {
    const g = (desenho: 'cronograma' | 'duplas' | 'dispersao', valores: number[][]) => conferirGrafico({ desenho, nomes: ['a', 'b', 'c'], valores });
    for (const d of ['cronograma', 'duplas', 'dispersao'] as const) expect(g(d, [[1, 2], [3, 5], [6, 9]])).toEqual([[1, 3, 6], [2, 5, 9]]);
    expect(conferirGrafico({ desenho: 'cronograma', nomes: ['a', 'b'], valores: [[1, 2], [3, 5]] })).toEqual([[1, 3], [2, 5]]);
    expect(conferirGrafico({ desenho: 'duplas', nomes: ['a', 'b'], valores: [[1, 2], [3, 5]] })).toEqual([[1, 2], [3, 5]]);
  });
  it('com as larguras fixadas pela IA, a página vazia também ganha foto', () => {
    const r = comporPagina({ clima: 'calmo', partes: [{ tipo: 'titulo', texto: 'Três trilhas' }, { ...PARTES.tabela!, colunas: 12 }, { ...PARTES.texto!, colunas: 12 }] }, EM_PE, { numero: 3 });
    expect(r.blocos.filter((b) => b.tipo === 'imagem')).toHaveLength(1);
    expect(defeitos(r.blocos, EM_PE)).toEqual([]);
  });
  it('sobre uma cor média, a letra é branca quando o branco se lê', () => {
    expect(contraste(tonsDaPagina(CLIMAS.calmo, '#0b7fab', 'papel').destaque.tinta, '#000000')).toBeGreaterThan(15);
    expect(contraste(tonsDaPagina(CLIMAS.calmo, '#d8f20a', 'papel').destaque.tinta, '#ffffff')).toBeGreaterThan(12);
  });
});
it('uma unidade comprida vai para o título do gráfico, e não para cada barra', () => {
  const r = JSON.stringify(comporPagina({ clima: 'calmo', partes: [{ tipo: 'grafico', titulo: 'Movimento no sábado', desenho: 'colunas', nomes: ['7h', '9h'], valores: [40, 180], depois: ' pessoas' }] }, EM_PE).blocos);
  expect(r).toContain('Movimento no sábado, em pessoas');
  expect(r).not.toContain('\\" pessoas');
  const jaDiz = JSON.stringify(comporPagina({ clima: 'calmo', partes: [{ tipo: 'grafico', titulo: 'Pessoas por hora', desenho: 'colunas', nomes: ['7h', '9h'], valores: [40, 180], depois: ' pessoas' }] }, EM_PE).blocos);
  expect(jaDiz).toContain('<p>Pessoas por hora</p>');
});
it('o alto da página e o texto de apoio começam na mesma linha', () => {
  const b = comporPagina({ clima: 'calmo', cabecalho: ['Clínica'], partes: [{ tipo: 'titulo', texto: 'A fila caiu pela metade', apoio: 'O que mudou nas seis unidades da rede, de janeiro a junho, contado por quem atende.' }, PARTES.grafico!] }, EM_PE, { numero: 2 }).blocos;
  const x = (t: string) => b.find((q) => q.tipo === 'texto' && q.html.includes(t))!.moldura!.x;
  expect(x('Clínica')).toBe(x('O que mudou'));
});
it('a cor viva se lê bem no cartão escuro, mesmo quando é apagada', () => {
  const { escuro } = tonsDaPagina(CLIMAS.calmo, '#2f7d4f', 'papel');
  expect(contraste(escuro.viva, escuro.fundo)).toBeGreaterThan(4.9);
});
it.each([['Relatório de leitura da escola, reunião de pais', 'calmo'], ['Guia do visitante do parque', 'editorial'], ['Balanço financeiro de 2026', 'suico'], ['Proposta comercial', 'impacto'], ['Festival de inverno', 'cartaz'], ['Aplicativo de pedidos: tecnologia', 'noturno'], ['Indicadores da operação', 'painel'], ['Método de ensaio da peça', 'tecnico']])('sem clima, o assunto escolhe: %s', (assunto, clima) => {
  expect(climaDoAssunto(assunto)).toBe(clima);
});
it('um assunto que não diz nada ainda escolhe sempre o mesmo clima', () => {
  expect(nomes).toContain(climaDoAssunto('xyz'));
  expect(climaDoAssunto('xyz')).toBe(climaDoAssunto('xyz'));
});
it('a IA pode mandar a largura de cada parte em colunas', () => {
  const r = comporPagina({ clima: 'impacto', partes: [{ ...PARTES.numero!, colunas: 4 }, { ...PARTES.texto!, colunas: 8 }] as Parte[] }, EM_PE), caixas = r.blocos.filter((b) => b.tipo === 'forma').slice(1);
  expect(caixas[1]!.moldura!.largura / caixas[0]!.moldura!.largura).toBeGreaterThan(1.9);
});
it('um título curto fica enorme, e um comprido continua inteiro', () => {
  const tamanho = (texto: string) => { const { blocos } = comporPagina({ clima: 'impacto', partes: [{ tipo: 'titulo', texto }, PARTES.grafico!] }, EM_PE), b = blocos[1]!; return b.tipo === 'elemento' ? Number(/([\d.]+)px/.exec(b.copia!.css)![1]) : b.estilo!.tamanho!; };
  expect(tamanho('A fila caiu')).toBeGreaterThan(110);
  expect(tamanho('Como o atendimento das doze lojas mudou depois que os pedidos passaram para uma fila só')).toBeGreaterThan(34);
});
it.each([
  [{ clima: 'fofo', partes: [] }, /fofo.*impacto/s],
  [{ partes: [{ tipo: 'video' }] }, /video.*titulo/s],
  [{ partes: [{ tipo: 'numero', texto: 'x' }] }, /numero.*valor/],
  [{ partes: [{ tipo: 'foto', nome: 'gato' }] }, /gato.*aneis-claros/s],
  [{ partes: [{ tipo: 'grafico', desenho: 'pizza', nomes: ['a'], valores: [1] }] }, /pizza.*rosca/s],
  [{ partes: [{ tipo: 'texto', text: 'x' }] }, /text\b.*texto/s],
] as const)('pedido errado %#: diz o que mandar no lugar', (pedido, mensagem) => expect(() => comporPagina(pedido as unknown as PaginaPedida, EM_PE)).toThrow(mensagem));

describe('gráficos prontos', () => {
  const g = (desenho: string, resto: object = {}) => ({ desenho, nomes: ['a', 'b', 'c'], valores: [1, 2, 3], ...resto }) as PedidoDeGrafico;
  const cores = { fundo: '#ffffff', tinta: '#111111', fraco: '#555555', destaque: '#ff0000', apoio: '#cccccc', sobreDestaque: '#ffffff' };
  it('os dados vêm nas primeiras linhas, e cada desenho tem o seu', () => {
    for (const d of Object.keys(DESENHOS)) {
      const dois = ['duplas', 'linhas', 'calor', 'dispersao', 'cronograma'].includes(d), r = codigoDoGrafico(g(d, dois ? { valores: [[1, 2, 3], [2, 3, 4]] } : {}), cores);
      expect(r.split('# desenho')[0]).toMatch(/^nome <- c\("a","b","c"\)\n[a-z]+\d? <- /);
    }
  });
  it('confere quantidade, texto no lugar de número e negativo em partes de um todo', () => {
    expect(() => conferirGrafico(g('colunas', { valores: [1, 2] }))).toThrow(/3 nomes.*2 valores/);
    expect(() => conferirGrafico(g('colunas', { valores: ['1', '2', '3'] }))).toThrow(/números/);
    expect(() => conferirGrafico(g('rosca', { valores: [1, -2, 3] }))).toThrow(/negativo/);
    expect(() => conferirGrafico(g('duplas'))).toThrow(/2 listas/);
  });
  it('um nome com aspas não quebra o código', () => expect(codigoDoGrafico(g('barras', { nomes: ['a"b', 'c\\d', 'e'] }), cores)).toContain('c("a\\"b","c\\\\d","e")'));
});
it('a conta da largura serve para o que está escrito', () => expect(larguraDoTexto('A fila', { fonte: 'Inter', tamanho: 100 })).toBeGreaterThan(50));
