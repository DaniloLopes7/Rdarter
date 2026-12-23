import type { Estilo } from '../tipos';
import { codigo, documento, modelo, peca, texto } from './comum';

const TINTA = '#16202b', MEDIA = '#55606d', COR = '#0b5d5a';
const corpo: Estilo = { fonte: 'Source Serif 4', tamanho: 16, entrelinha: 1.6, cor: TINTA };
const secao = (t: string) => texto(t, { fonte: 'Hanken Grotesk', tamanho: 22, peso: 700, espacamento: -0.02, entrelinha: 1.25, cor: TINTA });
const legenda = (t: string) => texto(t, { fonte: 'Hanken Grotesk', tamanho: 13, entrelinha: 1.45, cor: MEDIA });

const abertura = peca(
  'abertura-do-relatorio',
  `<header>
  <span class="tipo">{{tipo}}</span>
  <h1>{{titulo}}</h1>
  <p>{{resumo}}</p>
  <footer><span>{{periodo}}</span><span>{{autoria}}</span><span>{{versao}}</span></footer>
</header>`,
  `header { border-top: 4px solid ${COR}; padding-top: 16px; font-family: 'Hanken Grotesk', sans-serif; color: ${TINTA}; }
.tipo { font-size: 13px; font-weight: 600; color: ${COR}; }
h1 { max-width: 19ch; margin: 10px 0 14px; font-size: 48px; font-weight: 700; line-height: 1.02; letter-spacing: -0.035em; text-wrap: balance; }
p { max-width: 62ch; margin: 0; font: 19px/1.5 'Source Serif 4', serif; color: #35414e; }
footer { display: flex; gap: 28px; margin-top: 22px; font-size: 13px; color: ${MEDIA}; }`,
  {
    tipo: 'Relatório trimestral',
    titulo: 'As vendas dobraram até março',
    resumo: 'A loja vendeu 1.200 unidades no trimestre. Março respondeu por quase metade e serve de base para a meta de abril.',
    periodo: 'Janeiro a março de 2026',
    autoria: 'Preparado por Ana Lima',
    versao: 'Dados fictícios',
  },
);
const numeros = peca(
  'numeros-em-linha',
  `<dl>
  <div><dt>{{rotulo_1}}</dt><dd>{{valor_1}}</dd><p>{{nota_1}}</p></div>
  <div><dt>{{rotulo_2}}</dt><dd>{{valor_2}}</dd><p>{{nota_2}}</p></div>
  <div><dt>{{rotulo_3}}</dt><dd>{{valor_3}}</dd><p>{{nota_3}}</p></div>
</dl>`,
  `dl { display: grid; grid-template-columns: repeat(3, 1fr); margin: 6px 0 12px; border-block: 1px solid #cdd4da; font-family: 'Hanken Grotesk', sans-serif; color: ${TINTA}; }
div { padding: 14px 18px 15px; border-left: 1px solid #cdd4da; }
div:first-child { padding-left: 0; border-left: 0; }
dt { font-size: 13px; color: ${MEDIA}; }
dd { margin: 4px 0 5px; font-size: 38px; font-weight: 600; line-height: 1; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
div:first-child dd { color: ${COR}; }
p { margin: 0; font-size: 13px; color: ${MEDIA}; }`,
  {
    rotulo_1: 'Total do trimestre', valor_1: '1.200', nota_1: 'unidades vendidas',
    rotulo_2: 'Média mensal', valor_2: '400', nota_2: '60 a mais que em 2025',
    rotulo_3: 'Março', valor_3: '572', nota_3: '48% do trimestre',
  },
);
const aviso = peca(
  'nota-lateral',
  '<aside><strong>{{titulo}}</strong><p>{{texto}}</p></aside>',
  `aside { display: grid; grid-template-columns: 128px 1fr; gap: 18px; margin: 4px 0 14px; padding: 15px 18px; background: #eaf3f1; color: ${TINTA}; }
strong { font: 700 14px/1.6 'Hanken Grotesk', sans-serif; color: ${COR}; }
p { margin: 0; font: 15px/1.55 'Source Serif 4', serif; }`,
  { titulo: 'Leia com cuidado', texto: 'Os números de março ainda são provisórios. O fechamento sai no dia 10 e pode mudar o total em até 2%.' },
);
const passos = peca(
  'proximos-passos',
  `<ol>
  <li><b>{{passo_1}}</b><span>{{quem_1}}</span><time>{{prazo_1}}</time></li>
  <li><b>{{passo_2}}</b><span>{{quem_2}}</span><time>{{prazo_2}}</time></li>
  <li><b>{{passo_3}}</b><span>{{quem_3}}</span><time>{{prazo_3}}</time></li>
</ol>`,
  `ol { counter-reset: n; margin: 0; padding: 0; list-style: none; font: 15px/1.4 'Hanken Grotesk', sans-serif; color: ${TINTA}; }
li { counter-increment: n; display: grid; grid-template-columns: 26px 1fr 110px 84px; align-items: baseline; padding: 11px 0; border-top: 1px solid #cdd4da; }
li:last-child { border-bottom: 1px solid #cdd4da; }
li::before { content: counter(n); font-weight: 700; color: ${COR}; }
b { font-weight: 600; }
span { color: ${MEDIA}; }
time { text-align: right; font-variant-numeric: tabular-nums; }`,
  {
    passo_1: 'Confirmar os dados de março', quem_1: 'Financeiro', prazo_1: '10 de abril',
    passo_2: 'Definir a meta de abril', quem_2: 'Vendas', prazo_2: '14 de abril',
    passo_3: 'Repetir este relatório', quem_3: 'Ana Lima', prazo_3: '6 de julho',
  },
);
const barras = `semana <- c(62, 70, 66, 78, 84, 80, 91, 97, 94, 108, 115, 121, 134)
mes <- rep(c("Janeiro", "Fevereiro", "Março"), c(4, 4, 5))
cor <- c(Janeiro = "#c3d2d2", Fevereiro = "#8fb3b1", Março = "#0b5d5a")

par(mar = c(2.6, 0, 1, 0))
x <- barplot(semana, col = cor[mes], border = NA, space = c(0, rep(.18, 3), .7, rep(.18, 3), .7, rep(.18, 4)),
             axes = FALSE, ylim = c(0, 146))
text(x, semana + 6, semana, cex = .95, font = ifelse(mes == "Março", 2, 1), col = "#16202b")
mtext(unique(mes), side = 1, line = .8, at = tapply(x, factor(mes, unique(mes)), min) - .5, adj = 0, col = "#55606d")`;

export const relatorio = modelo('relatorio', 'Relatório', 'Conclusão, números e próximos passos', 'Básicos', () => {
  const p = documento(
    'Relatório',
    'v',
    [
      abertura,
      numeros,
      secao('Março puxou o resultado'),
      texto('A venda semanal passou de 62 para 134 unidades. O salto ficou nas quatro últimas semanas, depois que a loja começou a entregar no mesmo dia.', corpo),
      codigo(barras, false),
      legenda('Figura 1. Unidades vendidas em cada uma das 13 semanas do trimestre.'),
    ],
    [
      secao('Mês a mês'),
      texto('Todos os meses superaram o mesmo período de 2025. A distância aumentou de 8% em janeiro para 30% em março.', corpo),
      {
        tipo: 'tabela', id: '',
        linhas: [['Mês', '2025', '2026', 'Diferença'], ['Janeiro', '256', '276', '+8%'], ['Fevereiro', '324', '352', '+9%'], ['Março', '440', '572', '+30%'], ['Trimestre', '1.020', '1.200', '+18%']],
        alinhamentos: ['left', 'right', 'right', 'right'],
        estilo: { fonte: 'Hanken Grotesk', tamanho: 15, cor: TINTA },
      },
      secao('Como calculamos'),
      texto('O código soma as semanas de cada mês. Troque os valores de semana para atualizar o gráfico e esta conta.', corpo),
      codigo('tapply(semana, factor(mes, unique(mes)), sum)'),
      aviso,
      secao('Próximos passos'),
      passos,
    ],
  );
  p.pagina.margemLateral = 24;
  return p;
});
