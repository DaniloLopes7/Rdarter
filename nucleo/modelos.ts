import { constelacoes } from './modelos/constelacoes';
import { geometria } from './modelos/geometria';
import { onda } from './modelos/onda';
import { neon } from './modelos/neon';
import { recorte } from './modelos/recorte';
import { mare } from './modelos/mare';
import { texto, codigo, meia, em, documento } from './modelos/comum';
import { executivo } from './modelos/executivo';
import { artigo } from './modelos/artigo';
import { indicadores } from './modelos/indicadores';
import { proposta } from './modelos/proposta';
import { poster } from './modelos/poster';
import { revista } from './modelos/revista';
import { cartaz } from './modelos/cartaz';
import { caderno } from './modelos/caderno';
import type { Bloco, BlocoTabela, Estilo } from './tipos';
import { novoBloco } from './blocos';
import { elementoParaBloco } from './elemento';
import { ELEMENTOS_DO_APP } from './prontos';
import { GRADIENTES_PRONTOS } from './cor';
export { ELEMENTOS_DO_APP };
const titulo: Estilo = { tamanho: 30, negrito: true, entrelinha: 1.2 },
  subtitulo: Estilo = { tamanho: 21, negrito: true, entrelinha: 1.3 };
const painel: Estilo = { fonte: 'Inter', tamanho: 38, negrito: true, entrelinha: 1.15, cor: '#ffffff' };
const chamada: Estilo = { tema: 'azul', recuo: 18, fonte: 'Inter', tamanho: 16 };
export const tituloDoDocumento = (valor: string) => texto(valor, titulo);
export const detalheDoDocumento = (valor: string) => texto(valor, { cor: '#5c626b' });
const tabela = (): BlocoTabela => ({
  tipo: 'tabela',
  id: '',
  linhas: [
    ['Mês', 'Vendas', 'Situação'],
    ['Janeiro', '10', 'Fechado'],
    ['Fevereiro', '20', 'Fechado'],
    ['Março', '35', 'Provisório'],
  ],
  alinhamentos: ['left', 'right', 'left'],
});
function elemento(i: number, campos: Record<string, string>): Bloco {
  const b = elementoParaBloco(ELEMENTOS_DO_APP[i]!, '');
  if (b.tipo !== 'elemento') throw Error('Modelo sem campos');
  return { ...b, campos };
}
const indicador = (valor: string, rotulo = 'Indicador', descricao = 'descrição curta') =>
  elemento(1, { rotulo, valor, descricao });
const destaque = (texto: string) => elemento(0, { titulo: 'Atenção', texto });
const fundo = (cor: string, h: number) =>
  em(
    {
      ...novoBloco('forma', ''),
      tipo: 'forma',
      forma: 'retangulo',
      cantos: 0,
      estilo: { fundo: cor },
      travado: true,
    },
    0,
    0,
    210,
    h,
  );
export const EXEMPLO_RELATORIO = documento(
  'Relatório de vendas',
  'b',
  [
    texto('Relatório de vendas', titulo),
    detalheDoDocumento('Primeiro trimestre'),
    texto(
      'As vendas cresceram em todos os meses do trimestre. Março respondeu por mais da metade do total e deve servir de base para a meta de abril.',
      { tema: 'azul', recuo: 16 },
    ),
    meia(indicador('65', 'Total do trimestre', 'unidades vendidas')),
    meia(indicador('+75%', 'Março sobre fevereiro', 'de crescimento no mês')),
    texto('Média mensal', subtitulo),
    codigo('vendas <- c(10, 20, 35)\nmean(vendas)'),
    codigo('round(media, 1)'),
    meia(codigo('barplot(vendas)')),
    meia(destaque('Os números de março ainda são provisórios.')),
  ],
  [
    texto('Vendas por mês', subtitulo),
    tabela(),
    texto('Com média de 21,7 unidades por mês, a meta sugerida para abril é repetir o resultado de março.'),
    texto('Próximos passos', subtitulo),
    texto(
      '1. Confirmar os dados de março.\n2. Definir a meta de abril.\n3. Repetir este relatório em julho.',
    ),
  ],
);
const secao: Estilo = { ...subtitulo, fonte: 'Inter', recuo: 0.1 };
export const EXEMPLO_PAINEL = documento(
  'Painel do trimestre',
  'd',
  [
    fundo(GRADIENTES_PRONTOS[0]!.valor, 72),
    em(texto('Painel do trimestre', painel), 18, 18, 130),
    em(texto('Vendas de janeiro a março', { fonte: 'Inter', cor: '#d7e8ef' }), 18, 32, 110),
    em(indicador('65', 'Total', 'unidades vendidas'), 18, 52, 54, 38),
    em(indicador('21,7', 'Média mensal', 'unidades por mês'), 78, 52, 54, 38),
    em(indicador('+75%', 'Março', 'sobre fevereiro'), 138, 52, 54, 38),
    em(texto('Vendas por mês', secao), 18, 102, 100),
    em(codigo('vendas <- c(10, 20, 35)\nbarplot(vendas)', false), 18, 113, 112, 78),
    em(
      texto('Março respondeu por mais da metade do trimestre. A meta de abril parte desse resultado.', {
        ...chamada,
        entrelinha: 1.5,
      }),
      138,
      113,
      54,
      78,
    ),
    em(texto('Situação dos dados', secao), 18, 203, 100),
    em({ ...tabela(), estilo: { fonte: 'Inter', tamanho: 15 } }, 18, 214, 112),
    em({ ...destaque('Março ainda pode mudar.'), estilo: { fonte: 'Inter' } }, 138, 216, 54),
  ],
  [
    texto('Como os números foram calculados', subtitulo),
    texto('A média usa os três meses do trimestre. O crescimento compara março com fevereiro.'),
    codigo('mean(vendas)'),
    codigo('(35 - 20) / 20 * 100'),
  ],
);
function modelo(
  chave: 'branco' | 'relatorio' | 'painel' | 'exercicios',
  nome: string,
  descricao: string,
  titulo: string,
  ...paginas: Bloco[][]
) {
  return {
    grupo: 'Básicos',
    chave,
    nome,
    descricao,
    criar: () => documento(titulo, 'v', ...structuredClone(paginas)),
  };
}
const questao = (n: number, enunciado: string) =>
  texto(n + '. ' + enunciado, { tema: 'amarelo', recuo: 14 });
const resposta = (linhas: number) =>
  texto('Resposta:' + '\n'.repeat(linhas), { fundo: '#f3f4f6', recuo: 14, cor: '#5c626b' });
const tabelaCom = (linhas: string[][]): BlocoTabela => ({
  tipo: 'tabela',
  id: '',
  linhas,
  alinhamentos: linhas[0]!.map((_, i) => (i ? 'right' : 'left')),
});
const barrasDoMes = `par(mar=c(2.4,3,1.4,.4),las=1)
barras <- barplot(vendas, col=c("#a9c7f5","#6f9fea","#1f5fbf"), border=NA, ylim=c(0,40))
text(barras, vendas+2, vendas, font=2)`;
export const MODELOS = [
  modelo('branco', 'Em branco', 'Só um título', 'Documento sem título', [
    tituloDoDocumento('Documento sem título'),
  ]),
  modelo(
    'relatorio',
    'Relatório',
    'Resumo, números e conclusão',
    'Relatório',
    [
      elemento(2, { etiqueta: 'Relatório', titulo: 'Vendas do primeiro trimestre' }),
      texto('As vendas cresceram nos três meses. Março respondeu por mais da metade do total.', {
        tema: 'azul',
        recuo: 14,
      }),
      meia(indicador('65', 'Total', 'unidades vendidas')),
      meia(indicador('21,7', 'Média', 'unidades por mês')),
      texto('Vendas por mês', subtitulo),
      codigo('vendas <- c(Jan = 10, Fev = 20, Mar = 35)\nsum(vendas)'),
      codigo(barrasDoMes, false),
    ],
    [
      texto('Detalhes', subtitulo),
      texto('A tabela mostra o total de cada mês e quanto ele representa no trimestre.'),
      tabelaCom([
        ['Mês', 'Vendas', 'Parte do total'],
        ['Janeiro', '10', '15%'],
        ['Fevereiro', '20', '31%'],
        ['Março', '35', '54%'],
        ['Trimestre', '65', '100%'],
      ]),
      texto('Crescimento', subtitulo),
      texto('O código compara cada mês com o anterior. O resultado sai em porcentagem.'),
      codigo('round(100 * diff(vendas) / head(vendas, -1))'),
      destaque('Os números de março ainda são provisórios.'),
      texto('Conclusão', subtitulo),
      texto(
        'O ritmo de crescimento caiu de 100% para 75%, mas março vendeu 15 unidades a mais que fevereiro. A meta sugerida para abril é repetir o resultado de março.',
      ),
      texto('Próximos passos', subtitulo),
      texto('1. Confirmar os dados de março.\n2. Definir a meta de abril.\n3. Repetir este relatório em julho.'),
    ],
  ),
  modelo(
    'painel',
    'Painel',
    'Duas páginas em posição livre',
    'Painel',
    [
      fundo('#17181a', 64),
      em(texto('Painel do trimestre', painel), 18, 20, 150),
      em(texto('Vendas de janeiro a março', { fonte: 'Inter', cor: '#c3c8d0' }), 18, 35, 110),
      ...(
        [
          ['65', 'Total', 'unidades vendidas'],
          ['21,7', 'Média', 'unidades por mês'],
          ['+75%', 'Março', 'sobre fevereiro'],
        ] as const
      ).map(([v, r, d], i) => em(indicador(v, r, d), 18 + 60 * i, 76, 54, 38)),
      em(codigo('vendas <- c(Jan=10, Fev=20, Mar=35)\n' + barrasDoMes, false), 18, 126, 112, 92),
      em(texto('Março vendeu mais que janeiro e fevereiro juntos.\n\nFevereiro dobrou o resultado de janeiro. Em março, o crescimento foi menor, de 75%, mas sobre uma base maior.', chamada), 138, 126, 54, 92),
      em(texto('Leitura rápida', { ...painel, tamanho: 24, cor: '#17181a' }), 18, 230, 174),
      em(
        texto('O total chegou a 65 unidades. A página seguinte separa as vendas por produto.', {
          fonte: 'Inter',
          tamanho: 17,
        }),
        18,
        242,
        174,
      ),
    ],
    [
      fundo('#17181a', 44),
      em(texto('Vendas por produto', { ...painel, tamanho: 32 }), 18, 16, 150),
      em(
        codigo(
          `par(mar=c(2.4,3,2.2,.4),las=1)
produtos <- rbind(Caderno=c(6,11,18), Caneta=c(4,9,17))
colnames(produtos) <- c("Jan","Fev","Mar")
barplot(produtos, beside=TRUE, border=NA, col=c("#1f5fbf","#f0a63a"), ylim=c(0,22),
        legend.text=TRUE, args.legend=list(x="topleft", bty="n", border=NA))`,
          false,
        ),
        18,
        56,
        174,
        100,
      ),
      em(
        tabelaCom([
          ['Produto', 'Jan', 'Fev', 'Mar', 'Total'],
          ['Caderno', '6', '11', '18', '35'],
          ['Caneta', '4', '9', '17', '30'],
          ['Total', '10', '20', '35', '65'],
        ]),
        18,
        168,
        174,
      ),
      em(texto('A caneta cresceu mais rápido e quase alcançou o caderno em março.', chamada), 18, 218, 84, 38),
      em(texto('Confira o estoque de canetas antes de abril.', chamada), 108, 218, 84, 38),
    ],
  ),
  modelo(
    'exercicios',
    'Exercícios',
    'Questões, respostas e gabarito',
    'Lista de exercícios',
    [
      texto('Lista de exercícios', titulo),
      detalheDoDocumento('Nome:                                                            Data:'),
      texto('Use as notas abaixo nas questões 1 a 3.'),
      codigo('notas <- c(6, 7.5, 9, 8, 4.5, 7)\nlength(notas)'),
      questao(1, 'Calcule a média das notas. Mostre a conta.'),
      resposta(4),
      questao(2, 'Coloque as notas em ordem e encontre a mediana.'),
      resposta(4),
      questao(3, 'Quantas notas são maiores ou iguais a 7? Que parte do total elas representam?'),
      resposta(4),
    ],
    [
      texto('Leitura de gráfico', subtitulo),
      texto('O gráfico mostra quantos livros a turma leu em cada mês.'),
      codigo(
        `par(mar=c(2.4,3,1.2,.4),las=1)
livros <- c(Mar=12, Abr=18, Mai=15, Jun=24)
barras <- barplot(livros, col="#d9b13b", border=NA, ylim=c(0,28))
text(barras, livros+1.4, livros, font=2)`,
        false,
      ),
      questao(4, 'Em que mês a turma leu mais? Quantos livros a mais que em março?'),
      resposta(3),
      questao(5, 'De abril para maio, a leitura caiu. Escreva uma pergunta que ajudaria a entender o motivo.'),
      resposta(3),
    ],
    [
      texto('Gabarito', titulo),
      detalheDoDocumento('Retire esta página antes de entregar a lista à turma.'),
      questao(1, 'A soma é 42. Dividida por 6, dá média 7.'),
      codigo('mean(notas)'),
      questao(2, 'Em ordem: 4,5; 6; 7; 7,5; 8; 9. A mediana é 7,25, a média entre 7 e 7,5.'),
      codigo('median(notas)'),
      questao(3, 'São 4 das 6 notas, cerca de 67%.'),
      codigo('sum(notas >= 7)\nround(100 * mean(notas >= 7))'),
      questao(4, 'Junho, com 24 livros. São 12 a mais que em março.'),
      codigo('max(livros) - livros[["Mar"]]'),
      questao(5, 'Resposta aberta. Aceite perguntas que possam ser verificadas, como: houve prova em maio?'),
    ],
  ),
  executivo,
  artigo,
  indicadores,
  proposta,
  mare,
  poster,
  revista,
  cartaz,
  caderno,
  recorte,
  neon,
  onda,
  geometria,
  constelacoes,
];
