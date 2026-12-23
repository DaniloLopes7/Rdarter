import type { Bloco, Estilo } from '../tipos';
import { codigo, documento, modelo, peca, texto } from './comum';

const TINTA = '#1b1a22', MEDIA = '#5f5c69', COR = '#5a2fc2', LINHA = '#b9b5c6';
const corpo: Estilo = { fonte: 'Source Serif 4', tamanho: 16, entrelinha: 1.55, cor: TINTA };
const cabecalho = peca(
  'cabecalho-da-lista',
  `<header>
  <p>{{disciplina}}</p>
  <h1>{{titulo}}</h1>
  <div><span class="nome">{{nome}}</span><span>{{turma}}</span><span>{{data}}</span><b>{{nota}}</b></div>
</header>`,
  `header { font-family: 'Hanken Grotesk', sans-serif; color: ${TINTA}; }
p { margin: 0 0 8px; font-size: 14px; font-weight: 600; color: ${COR}; }
h1 { margin: 0; font-size: 38px; font-weight: 700; line-height: 1.06; letter-spacing: -0.03em; }
div { display: grid; grid-template-columns: 1fr 110px 120px 76px; gap: 16px; align-items: end; height: 62px; margin-top: 6px; }
span { padding-bottom: 5px; border-bottom: 1px solid ${TINTA}; font-size: 13px; color: ${MEDIA}; }
b { align-self: stretch; padding: 6px 9px; border: 1px solid ${TINTA}; border-radius: 8px; font-size: 13px; font-weight: 400; color: ${MEDIA}; }`,
  { disciplina: 'Matemática, 8º ano', titulo: 'Média, mediana e gráficos', nome: 'Nome', turma: 'Turma', data: 'Data', nota: 'Nota' },
);
const questao = (numero: string, enunciado: string, valor: string) => peca(
  'questao',
  '<section><b>{{numero}}</b><p>{{enunciado}}</p><span>{{valor}}</span></section>',
  `section { display: grid; grid-template-columns: 34px 1fr auto; align-items: baseline; padding-top: 12px; border-top: 1.5px solid ${TINTA}; color: ${TINTA}; }
b { font: 700 24px/1 'Hanken Grotesk', sans-serif; letter-spacing: -0.02em; color: ${COR}; }
p { margin: 0; font: 600 16.5px/1.45 'Source Serif 4', serif; }
span { padding-left: 18px; font: 13px/1.45 'Hanken Grotesk', sans-serif; color: ${MEDIA}; }`,
  { numero, enunciado, valor },
);
/** Papel quadriculado, para a conta. */
const conta = (altura: number) => peca(
  'espaco-para-conta',
  '<div><span>{{rotulo}}</span></div>',
  `div { height: ${altura}px; margin-left: 34px; padding: 6px 10px; border: 1px solid #d5d1e2; border-radius: 6px; background: linear-gradient(#e9e6f3 1px, transparent 1px) 0 -1px / 100% 19px, linear-gradient(90deg, #e9e6f3 1px, transparent 1px) -1px 0 / 19px 100%; }
span { font: 13px/1.4 'Hanken Grotesk', sans-serif; color: ${MEDIA}; background: #ffffff; }`,
  { rotulo: 'Conta' },
);
const linhas = (n: number) => peca(
  'linhas-para-resposta',
  `<div><span>{{rotulo}}</span>${'<i></i>'.repeat(n - 1)}</div>`,
  `div { margin-left: 34px; font: 13px/1 'Hanken Grotesk', sans-serif; color: ${MEDIA}; }
span, i { display: block; height: 30px; padding-top: 12px; border-bottom: 1px solid ${LINHA}; }`,
  { rotulo: 'Resposta' },
);
const opcoes = (a: string, b: string, c: string, d: string) => peca(
  'alternativas',
  '<ol><li>{{a}}</li><li>{{b}}</li><li>{{c}}</li><li>{{d}}</li></ol>',
  `ol { counter-reset: n; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 0 0 0 34px; padding: 0; list-style: none; font: 16px/24px 'Source Serif 4', serif; color: ${TINTA}; }
li { counter-increment: n; display: flex; gap: 9px; }
li::before { content: counter(n, upper-alpha); flex: none; width: 24px; height: 24px; border: 1.2px solid ${TINTA}; border-radius: 50%; font: 600 12.5px/22px 'Hanken Grotesk', sans-serif; text-align: center; }`,
  { a, b, c, d },
);
const resposta = (numero: string, resultado: string, explicacao: string) => peca(
  'resposta-do-gabarito',
  '<section><b>{{numero}}</b><strong>{{resultado}}</strong><p>{{explicacao}}</p></section>',
  `section { display: grid; grid-template-columns: 34px 150px 1fr; align-items: baseline; padding-top: 12px; border-top: 1px solid ${LINHA}; color: ${TINTA}; }
b { font: 700 20px/1 'Hanken Grotesk', sans-serif; color: ${COR}; }
strong { padding-right: 14px; font: 700 16px/1.4 'Hanken Grotesk', sans-serif; }
p { margin: 0; font: 15.5px/1.5 'Source Serif 4', serif; }`,
  { numero, resultado, explicacao },
);
const titulo = (t: string): Bloco => texto(t, { fonte: 'Hanken Grotesk', tamanho: 26, peso: 700, espacamento: -0.025, entrelinha: 1.2, cor: TINTA });
const livros = `livros <- c(Março = 12, Abril = 18, Maio = 15, Junho = 24)

par(mar = c(2.2, 2.2, 1, 0), las = 1, mgp = c(2, .4, 0), col.axis = "#5f5c69")
x <- barplot(livros, col = "#8f6fe0", border = NA, axes = FALSE, axisnames = FALSE, space = .7, ylim = c(0, 27))
abline(h = seq(0, 25, 5), col = "#e3e0ec")
barplot(livros, col = "#8f6fe0", border = NA, axes = FALSE, axisnames = FALSE, space = .7, add = TRUE)
axis(2, seq(0, 25, 5), lwd = 0)
mtext(names(livros), 1, .6, at = x, col = "#1b1a22")`;

export const exercicios = modelo('exercicios', 'Exercícios', 'Questões, espaço para responder e gabarito', 'Básicos', () => {
  const p = documento(
    'Lista de exercícios',
    'v',
    [
      cabecalho,
      texto('Seis colegas fizeram a mesma prova. Use as notas deles nas questões 1, 2 e 3.', corpo),
      codigo('notas <- c(6, 7.5, 9, 8, 4.5, 7)'),
      questao('1', 'Calcule a média das notas. Mostre a conta.', '2 pontos'),
      conta(190),
      questao('2', 'Coloque as notas em ordem crescente. Qual é a mediana?', '2 pontos'),
      conta(190),
      questao('3', 'Que parte dos colegas tirou 7 ou mais?', '1 ponto'),
      opcoes('Um terço', 'Metade', 'Dois terços', 'Todos'),
    ],
    [
      titulo('Quantos livros a turma leu'),
      codigo(livros, false),
      questao('4', 'Em que mês a turma leu mais? Quantos livros a mais que em março?', '2 pontos'),
      linhas(3),
      questao('5', 'A leitura caiu de abril para maio. Escreva uma pergunta que ajude a descobrir o motivo e diga como você a responderia.', '3 pontos'),
      linhas(5),
    ],
    [
      titulo('Gabarito'),
      texto('Retire esta página antes de entregar a lista à turma.', { ...corpo, cor: MEDIA }),
      resposta('1', 'Média 7', 'A soma das notas é 42. Dividida por 6 colegas, dá 7.'),
      codigo('mean(notas)'),
      resposta('2', 'Mediana 7,25', 'Em ordem: 4,5; 6; 7; 7,5; 8; 9. A mediana é a média entre as duas do meio, 7 e 7,5.'),
      codigo('median(notas)'),
      resposta('3', 'C, dois terços', 'Quatro das seis notas são 7 ou mais: 7, 7,5, 8 e 9.'),
      codigo('mean(notas >= 7)'),
      resposta('4', 'Junho, 12 a mais', 'Foram 24 livros em junho e 12 em março.'),
      resposta('5', 'Resposta aberta', 'Aceite perguntas que dê para verificar, como “Houve prova em maio?”, com uma forma de buscar a resposta.'),
    ],
  );
  p.pagina.margemLateral = 22;
  return p;
});
