import { constelacoes } from './modelos/constelacoes';
import { geometria } from './modelos/geometria';
import { onda } from './modelos/onda';
import { neon } from './modelos/neon';
import { recorte } from './modelos/recorte';
import { mare } from './modelos/mare';
import { texto, codigo, meia, em, documento, modelo } from './modelos/comum';
import { relatorio } from './modelos/relatorio';
import { painel } from './modelos/painel';
import { exercicios } from './modelos/exercicios';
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
const letreiro: Estilo = { fonte: 'Inter', tamanho: 38, negrito: true, entrelinha: 1.15, cor: '#ffffff' };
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
    em(texto('Painel do trimestre', letreiro), 18, 18, 130),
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
/** Folha vazia: sem texto e sem rodapé. */
const branco = modelo('branco', 'Em branco', 'Uma folha vazia', 'Básicos', () => {
  const p = documento('Documento sem título', 'v', []);
  p.pagina.rodape = { numero: false, titulo: false, data: false };
  return p;
});
export const MODELOS = [
  branco,
  relatorio,
  painel,
  exercicios,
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
