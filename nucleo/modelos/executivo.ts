import type { Bloco } from '../tipos';
import { edicao, em, forma, grafico, linha, modelo, peca, tabelaDe } from './comum';

const MAR = '#073634', LIMA = '#cbf781', MENTA = '#e4f4ea', FIO = '#b8cfc6', APOIO = '#3f625c';
const F = { fonte: 'Hanken Grotesk' } as const, S = { fonte: 'Newsreader Display', peso: 400, espacamento: -0.02, entrelinha: 1.12 } as const;
const fio = (y: number, x = 18, largura = 174, cor = FIO) => forma(cor, x, y, largura, 0.3);
const cabeca = (parte: string, titulo: string): Bloco[] => [
  linha(parte, 14, MAR, 16, 18, 90, { ...F, peso: 700 }),
  linha('Vendas no trimestre', 14, APOIO, 16, 110, 82, { ...F, alinhamento: 'right' }),
  fio(24),
  linha(titulo, 54, MAR, 32, 18, 174, S),
];
const rotulo = (t: string, y: number) => linha(t, 15, MAR, y, 18, 42, { ...F, peso: 700 });
const corpo = (t: string, y: number, tamanho = 18) => linha(t, tamanho, MAR, y, 66, 126, { ...F, entrelinha: 1.5 });
const numero = (valor: string, nome: string, x: number, y: number) => em(
  peca(
    'numero-do-resumo',
    '<div><strong>{{valor}}</strong><span>{{nome}}</span></div>',
    `strong { display: block; margin-left: -0.03em; font: 300 84px/1.1 'Newsreader Display', serif; letter-spacing: -0.035em; color: ${MAR}; }
span { display: block; margin-top: 4px; font: 15px/1.35 'Hanken Grotesk', sans-serif; color: ${APOIO}; }`,
    { valor, nome },
  ), x, y, 52);

const barras = `par(bg = "#073634", mar = rep(0, 4), xaxs = "i", yaxs = "i")
pedidos <- c(Janeiro = 80, Fevereiro = 96, Março = 120)
plot(NULL, xlim = c(0, 3), ylim = c(0, 142), axes = FALSE, ann = FALSE)
rect(0:2, 0, 1:3, pedidos, col = c("#0e4a46", "#1d6a61", "#cbf781"), border = NA)
text(0:2 + .27, pedidos + 11, pedidos, adj = 0, cex = 2.1, font = 2, col = c("#a9d3c8", "#a9d3c8", "#cbf781"))
text(0:2 + .27, 9, names(pedidos), adj = 0, cex = 1.2, col = c("white", "white", "#073634"))`;
const partes = `par(bg = "white", mar = rep(0, 4), xaxs = "i", yaxs = "i")
plot(NULL, xlim = c(0, 296), ylim = c(0, 1), axes = FALSE, ann = FALSE)
rect(c(0, 181.5), 0, c(180, 296), 1, col = c("#073634", "#cbf781"), border = NA)
text(c(9, 190.5), .66, c("61%", "39%"), adj = 0, font = 2, cex = 2.2, col = c("white", "#073634"))
text(c(9, 190.5), .27, c("Loja virtual", "Parceiros"), adj = 0, cex = 1.15, col = c("white", "#073634"))`;
const canais = `loja <- c(45, 60, 75)
parceiros <- c(35, 36, 45)

par(bg = "white", mar = c(2.2, 2.2, .6, 8.2), las = 1, cex.axis = 1.1, mgp = c(2, .4, 0), col.axis = "#3f625c")
plot(NULL, xlim = c(1, 3), ylim = c(20, 80), axes = FALSE, ann = FALSE, xaxs = "i")
abline(h = seq(20, 80, 20), col = "#dcebe3")
axis(1, 1:3, c("Janeiro", "Fevereiro", "Março"), lwd = 0)
axis(2, seq(20, 80, 20), lwd = 0)
lines(parceiros, lwd = 4, col = "#69ad94")
lines(loja, lwd = 6, col = "#073634")
points(c(3, 3), c(75, 45), pch = 16, cex = 1.9, col = c("#073634", "#69ad94"), xpd = NA)
text(3.07, c(76, 46), c("75", "45"), adj = c(0, 0), xpd = NA, font = 2, cex = 1.7, col = c("#073634", "#2f7a60"))
text(3.07, c(73, 43), c("Loja virtual", "Parceiros"), adj = c(0, 1), xpd = NA, cex = 1.05, col = c("#073634", "#2f7a60"))`;
const meta = `par(bg = "white", mar = rep(0, 4), xaxs = "i", yaxs = "i")
plot(NULL, axes = FALSE, ann = FALSE, xlim = c(0, 138), ylim = c(0, 2.5))
rect(c(0, 75.6, 0, 80.6), c(1.5, 1.5, .1, .1), c(75, 120, 80, 125), c(2.3, 2.3, .9, .9), col = c("#073634", "#69ad94"), border = NA)
text(c(3, 78.6, 3, 83.6), c(1.9, 1.9, .5, .5), c("75 da loja", "45 de parceiros", "80 da loja", "45 de parceiros"), adj = 0, cex = 1.2, col = c("white", "#073634"))
text(c(122.5, 127.5), c(1.9, .5), c(120, 125), adj = 0, font = 2, cex = 1.7, col = "#073634")`;

export const executivo = modelo('executivo', 'Relatório executivo', 'Resumo, análise e plano', 'Profissionais', () =>
  edicao(
    'Vendas no trimestre',
    [
      forma(MAR),
      linha('Relatório executivo', 15, '#ffffff', 16, 18, 90, { ...F, peso: 700 }),
      linha('Janeiro a março de 2026', 15, '#c4ddd4', 16, 110, 82, { ...F, alinhamento: 'right' }),
      em(
        peca(
          'numero-da-capa',
          '<div>{{numero}}</div>',
          `div { margin-left: -0.05em; font: 300 258px/1.05 'Newsreader Display', serif; letter-spacing: -0.06em; color: ${LIMA}; }`,
          { numero: '+50%' },
        ), 18, 33, 178),
      linha('Os pedidos cresceram em todos os meses do trimestre', 42, '#ffffff', 111, 18, 160, S),
      grafico(barras, 0, 170, 210, 127),
    ],
    [
      ...cabeca('Resumo', 'A loja virtual puxou a alta'),
      rotulo('O que aconteceu', 62),
      corpo('Dos 40 pedidos a mais entre janeiro e março, 30 vieram da loja virtual. Os parceiros trouxeram os outros 10, quase todos em março.', 60.5, 20),
      forma(MENTA, 0, 96, 210, 58),
      numero('296', 'pedidos no trimestre', 18, 107), numero('180', 'pela loja virtual', 78, 107), numero('116', 'por parceiros', 138, 107),
      rotulo('De onde vieram', 170),
      grafico(partes, 66, 169, 126, 34),
      fio(216),
      rotulo('O que muda', 223),
      corpo('A loja já concentra seis em cada dez pedidos. A expedição precisa de reforço antes da próxima campanha, ou o prazo de entrega passa de três dias.', 221.5, 20),
      linha('Dados fictícios.', 13, APOIO, 275, 18, 174, F),
    ],
    [
      ...cabeca('Análise', 'A distância aumentou'),
      rotulo('Pedidos por mês', 68),
      grafico(canais, 60, 66, 132, 88),
      fio(166),
      rotulo('Em números', 173),
      em(
        tabelaDe([['Mês', 'Loja virtual', 'Parceiros', 'Total'], ['Janeiro', '45', '35', '80'], ['Fevereiro', '60', '36', '96'], ['Março', '75', '45', '120'], ['Trimestre', '180', '116', '296']], MAR, 17),
        66, 170, 126),
      fio(229),
      rotulo('Leitura', 236),
      corpo('A loja ganhou 15 pedidos por mês. Os parceiros ficaram parados em fevereiro e só reagiram em março, com a promoção de frete.', 234.5, 18),
      linha('Dados fictícios.', 13, APOIO, 275, 18, 174, F),
    ],
    [
      ...cabeca('Plano', 'Meta de abril: 125 pedidos'),
      rotulo('De onde vem a meta', 62),
      linha('Março', 14, APOIO, 60, 66, 60, F),
      grafico(meta, 66, 66, 126, 47),
      linha('Abril', 14, APOIO, 113.5, 66, 60, F),
      fio(128),
      rotulo('O que fazer', 135),
      em(
        tabelaDe([['Ação', 'Responsável', 'Prazo'], ['Separar espaço', 'Expedição', '5 de abril'], ['Rever os prazos', 'Comercial', '12 de abril'], ['Avisar a entrega', 'Atendimento', '19 de abril'], ['Medir o resultado', 'Gerência', '30 de abril']], MAR, 16),
        66, 132, 126),
      forma(LIMA, 0, 214, 210, 83),
      rotulo('Decisão pedida', 236),
      linha('Aprovar uma pessoa a mais na expedição durante o mês de abril', 40, MAR, 233, 66, 128, S),
    ],
  ),
);
