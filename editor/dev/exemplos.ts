import { novoBloco, PAGINA_PADRAO } from '../../nucleo/blocos';
import { EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Estilo, Projeto } from '../../nucleo/tipos';

type Criar = (id: string) => Bloco;
const titulo = (t: string): Criar => id => ({ ...novoBloco('titulo', id), html: `<p>${t}</p>` } as Bloco);
const texto = (t: string, estilo?: Estilo): Criar => id => ({ ...novoBloco('texto', id), html: `<p>${t}</p>`, ...(estilo && { estilo }) } as Bloco);
const codigo = (r: string): Criar => id => ({ ...novoBloco('codigo', id), r } as Bloco);
const documento = (nome: string, prefixo: string, blocos: Criar[]): Projeto => ({
  formato: 'rdarter/projeto', versao: 2, titulo: nome, pagina: structuredClone(PAGINA_PADRAO),
  secoes: [{ id: `${prefixo}0`, modo: 'fluxo', blocos: blocos.map((criar, i) => criar(`${prefixo}${i + 1}`)) }],
});
const enunciado: Estilo = { tema: 'amarelo', recuo: 14 };

/** O Relatório de vendas com o erro do bloco b8 corrigido, como nas telas de Prévia do protótipo. */
export const RELATORIO_CORRIGIDO = trocarBloco(EXEMPLO_RELATORIO, 'b8', b => ({ ...b, r: 'round(mean(vendas), 1)' } as Bloco));

const haDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };
/** 14 de dezembro mais recente, ao meio-dia. */
function quatorzeDeDezembro() {
  const agora = new Date(), d = new Date(agora.getFullYear(), 11, 14, 12);
  if (d > agora) d.setFullYear(d.getFullYear() - 1);
  return d.toISOString();
}

/** Os projetos da tela Projetos do protótipo, na mesma ordem. Os dois de hoje têm a mesma hora: 1 ms a mais inverteria a lista. */
export const projetosDeExemplo = (hoje = haDias(0)): { pasta: string; editadoEm: string; projeto: Projeto }[] => [
  { pasta: '/exemplos/Relatório de vendas', editadoEm: hoje, projeto: EXEMPLO_RELATORIO },
  { pasta: '/exemplos/Painel do trimestre', editadoEm: hoje, projeto: EXEMPLO_PAINEL },
  {
    pasta: '/exemplos/Lista de exercícios 3', editadoEm: haDias(1), projeto: documento('Lista de exercícios 3', 'e', [
      titulo('Lista de exercícios 3'), texto('1. Calcule a média e a mediana das notas.', enunciado), codigo('notas <- c(6, 7.5, 9, 8)\nmean(notas)\nmedian(notas)'),
      texto('2. Calcule o desvio padrão.', enunciado), codigo('sd(notas)'), texto('3. Desenhe as notas em barras.', enunciado), codigo('barplot(notas)'),
    ]),
  },
  {
    pasta: '/exemplos/Temperaturas da semana', editadoEm: quatorzeDeDezembro(), projeto: documento('Temperaturas da semana', 't', [
      titulo('Temperaturas da semana'), texto('Medições feitas às 15 horas, em graus Celsius.', { cor: '#5c626b' }), codigo('temp <- c(27, 29, 31, 28, 26)\nmax(temp)'),
      codigo('barplot(temp)'), texto('O dia mais quente foi quarta-feira, com 31 graus.', { tema: 'verde', recuo: 14 }),
    ]),
  },
];
