import type { Bloco } from '../tipos';
import { em, edicao, grafico, letra, modelo, peca, tabelaDe } from './comum';

const TINTA = '#14171f', MEDIA = '#5d6470', AZUL = '#2f4bd8', PAPEL = '#eef0f4';
const F = { fonte: 'Hanken Grotesk' } as const;
const cartao = (x: number, y: number, w: number, h: number, fundo = '#ffffff') =>
  em({ tipo: 'forma', id: '', forma: 'retangulo', cantos: 12, travado: true, estilo: { fundo } }, x, y, w, h);
const rotulo = (t: string, x: number, y: number, w: number) => em(letra(t, 16, TINTA, { ...F, peso: 700, espacamento: -0.01 }), x, y, w);
const nota = (t: string, x: number, y: number, w: number) => em(letra(t, 13, MEDIA, F), x, y, w);
const cabeca = (titulo: string, detalhe: string) => em(
  peca(
    'cabeca-do-painel',
    '<header><h1>{{titulo}}</h1><p>{{detalhe}}</p></header>',
    `header { display: flex; justify-content: space-between; align-items: baseline; font-family: 'Hanken Grotesk', sans-serif; color: ${TINTA}; }
h1 { margin: 0; font-size: 32px; font-weight: 700; line-height: 1.1; letter-spacing: -0.03em; }
p { margin: 0; font-size: 14px; color: ${MEDIA}; }`,
    { titulo, detalhe },
  ), 14, 14, 182);
const indicador = (campos: { rotulo: string; valor: string; mudanca: string; nota: string }, x: number, tom: 'azul' | 'verde' | 'vermelho') => em(
  peca(
    'indicador-do-painel',
    '<section><span>{{rotulo}}</span><strong>{{valor}}</strong><p><b>{{mudanca}}</b> {{nota}}</p></section>',
    `section { display: flex; flex-direction: column; padding: 16px 18px; border-radius: 12px; font-family: 'Hanken Grotesk', sans-serif; ${tom === 'azul' ? `background: ${AZUL}; color: #ffffff;` : `background: #ffffff; color: ${TINTA};`} }
span { font-size: 14px; }
strong { margin: 8px 0 auto; font-size: 42px; font-weight: 600; line-height: 1; letter-spacing: -0.035em; }
p { margin: 0; font-size: 13px; color: ${tom === 'azul' ? '#dfe4ff' : MEDIA}; }
b { color: ${{ azul: '#ffffff', verde: '#136b45', vermelho: '#b3261e' }[tom]}; }`,
    campos,
  ), x, 32, 57.3, 38);
const recado = (titulo: string, texto: string, y: number, h: number) => em(
  peca(
    'recado-do-painel',
    '<aside><strong>{{titulo}}</strong><p>{{texto}}</p></aside>',
    `aside { display: grid; grid-template-columns: 172px 1fr; align-items: center; gap: 22px; padding: 0 24px; border-radius: 12px; background: ${TINTA}; color: #ffffff; font-family: 'Hanken Grotesk', sans-serif; }
strong { font-size: 19px; font-weight: 700; line-height: 1.2; letter-spacing: -0.015em; }
p { margin: 0; font-size: 15px; line-height: 1.5; color: #d9dde6; }`,
    { titulo, texto },
  ), 14, y, 182, h);
const pe = (t: string) => nota(t, 14, 280, 182);

const semanas = `vendas <- c(62, 70, 66, 78, 84, 80, 91, 97, 94, 108, 115, 121, 134)
meta <- seq(66, 104, length.out = 13)

par(mar = c(2, 2.4, .6, 3.6), las = 1, mgp = c(2, .5, 0), cex.axis = .95, col.axis = "#5d6470")
plot(NULL, xlim = c(1, 13), ylim = c(40, 142), axes = FALSE, ann = FALSE, xaxs = "i")
abline(h = seq(40, 140, 20), col = "#e6e8ee")
axis(2, seq(40, 140, 20), lwd = 0)
axis(1, c(1, 5, 9), c("Janeiro", "Fevereiro", "Março"), lwd = 0, hadj = 0)
polygon(c(1, 1:13, 13), c(40, vendas, 40), col = "#2f4bd81a", border = NA)
lines(meta, lwd = 2, lty = 3, col = "#5d6470")
lines(vendas, lwd = 4, col = "#2f4bd8")
points(13, 134, pch = 21, cex = 1.7, lwd = 3, bg = "white", col = "#2f4bd8", xpd = NA)
text(13.35, c(134, 104), c("134", "Meta"), adj = 0, xpd = NA, font = 2, col = c("#2f4bd8", "#5d6470"))`;
const produtos = `total <- c(Estojo = 144, Agenda = 216, Caneta = 336, Caderno = 504)

par(mar = c(0, 4.6, 0, 2.6), las = 1)
y <- barplot(total, horiz = TRUE, axes = FALSE, axisnames = FALSE, border = NA, space = .75, xlim = c(0, 504),
             col = c("#c9cfdd", "#c9cfdd", "#c9cfdd", "#2f4bd8"))
text(-20, y, names(total), adj = 1, xpd = NA, col = "#14171f")
text(total + 14, y, total, adj = 0, xpd = NA, font = 2, col = "#14171f")`;
const quatro = `mes <- list(Caderno = c(110, 146, 248), Caneta = c(72, 96, 168), Agenda = c(62, 70, 84), Estojo = c(32, 40, 72))

par(mfrow = c(1, 4), mar = c(2.2, .8, 2.6, .8))
for (nome in names(mes)) {
  v <- mes[[nome]]
  x <- barplot(v, axes = FALSE, border = NA, space = .22, ylim = c(0, 270), col = c("#d5d9e4", "#a5b1ea", "#2f4bd8"))
  text(x, v + 13, v, font = c(1, 1, 2), cex = 1.15, col = "#14171f")
  mtext(c("Jan", "Fev", "Mar"), 1, .5, at = x, cex = .8, col = "#5d6470")
  mtext(nome, 3, .9, at = x[1] - .5, adj = 0, font = 2, cex = .95, col = "#14171f")
}`;

export const painel = modelo('painel', 'Painel', 'Indicadores em duas páginas de posição livre', 'Básicos', () => {
  const primeira: Bloco[] = [
    cabeca('Painel do trimestre', 'Janeiro a março de 2026'),
    indicador({ rotulo: 'Unidades vendidas', valor: '1.200', mudanca: '+18%', nota: 'sobre 2025' }, 14, 'azul'),
    indicador({ rotulo: 'Receita', valor: 'R$ 22.080', mudanca: '+21%', nota: 'sobre 2025' }, 76.3, 'verde'),
    indicador({ rotulo: 'Devoluções', valor: '2,1%', mudanca: '0,1 ponto', nota: 'acima da meta' }, 138.7, 'vermelho'),
    cartao(14, 75, 182, 98),
    rotulo('Vendas passaram da meta em março', 21, 81, 160),
    nota('Unidades por semana', 21, 88, 100),
    grafico(semanas, 20, 95, 172, 74),
    cartao(14, 178, 88.5, 62), cartao(107.5, 178, 88.5, 62),
    rotulo('Caderno lidera', 21, 184, 74),
    nota('Unidades por produto', 21, 191, 74),
    grafico(produtos, 20, 198, 78, 38),
    rotulo('Metas', 114.5, 184, 74),
    em(tabelaDe([['', 'Meta', 'Trimestre'], ['Unidades', '1.100', '1.200'], ['Preço médio', 'R$ 18,00', 'R$ 18,40'], ['Devoluções', '2,0%', '2,1%']], TINTA, 14), 114.5, 191, 74.5),
    recado('O que fazer agora', 'Repor cadernos antes de 15 de abril. No ritmo atual, o estoque acaba em três semanas.', 245, 28),
    pe('Dados fictícios. A meta cresce em linha reta ao longo do trimestre.'),
  ];
  const segunda: Bloco[] = [
    cabeca('Vendas por produto', 'Janeiro a março de 2026'),
    cartao(14, 32, 182, 92),
    rotulo('Todos cresceram, em ritmos diferentes', 21, 38, 160),
    nota('Unidades por mês, na mesma escala', 21, 45, 100),
    grafico(quatro, 18, 53, 174, 67),
    cartao(14, 129, 182, 79),
    rotulo('Detalhe por mês', 21, 135, 160),
    em(tabelaDe([['Produto', 'Janeiro', 'Fevereiro', 'Março', 'Total'], ['Caderno', '110', '146', '248', '504'], ['Caneta', '72', '96', '168', '336'], ['Agenda', '62', '70', '84', '216'], ['Estojo', '32', '40', '72', '144'], ['Total', '276', '352', '572', '1.200']], TINTA, 14.5), 21, 143, 168),
    cartao(14, 213, 88.5, 27), cartao(107.5, 213, 88.5, 27),
    rotulo('Caneta e estojo', 21, 217.5, 74),
    nota('Mais que dobraram de janeiro a março.', 21, 225, 74),
    rotulo('Agenda perde força', 114.5, 217.5, 74),
    nota('Cresceu 35%. É um produto de começo de ano.', 114.5, 225, 74),
    recado('Para abril', 'Troque parte do espaço das agendas por canetas e estojos, que ganharam ritmo.', 245, 28),
    pe('Dados fictícios.'),
  ];
  const p = edicao('Painel', primeira, segunda);
  for (const s of p.secoes) s.fundo = PAPEL;
  return p;
});
