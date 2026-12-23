import type { Bloco } from '../tipos';
import { edicao, em, forma, grafico, linha, modelo, peca, tabelaDe } from './comum';

const PAPEL = '#fff4dc', TELHA = '#8a2a16', SOL = '#f99953', TINTA = '#3d1a10', APOIO = '#7a4a38', FIO = '#e3c9a4';
const F = { fonte: 'DM Sans' } as const, S = { fonte: 'Playfair Display', peso: 600, espacamento: -0.02, entrelinha: 1.35 } as const;
const fio = (y: number, x = 18, largura = 174, cor = FIO) => forma(cor, x, y, largura, 0.4);
const pagina = (n: string, titulo: string): Bloco[] => [
  linha(titulo, 52, TELHA, 16, 18, 174, S),
  fio(279),
  linha('Mapa da feira, proposta 08', 13, APOIO, 283, 18, 100, F),
  linha(n, 13, APOIO, 283, 152, 40, { ...F, alinhamento: 'right' }),
];
const titulinho = (t: string, x: number, y: number, w: number, cor = TELHA) => linha(t, 18, cor, y, x, w, { ...F, peso: 700 });
const corpo = (t: string, x: number, y: number, w: number, tamanho = 16.5, cor = TINTA) => linha(t, tamanho, cor, y, x, w, { ...F, entrelinha: 1.55 });
const entrega = (campos: { quantos: string; nome: string; detalhe: string }, x: number, escuro: boolean) => em(
  peca(
    'entrega',
    '<section><strong>{{quantos}}</strong><b>{{nome}}</b><p>{{detalhe}}</p></section>',
    `section { display: flex; flex-direction: column; padding: 18px 20px 20px; border-radius: 999px 999px 0 0; background: ${escuro ? TELHA : SOL}; color: ${escuro ? '#ffffff' : TINTA}; font-family: 'DM Sans', sans-serif; text-align: center; }
strong { margin: 34px 0 auto; font: 600 104px/1 'Playfair Display', serif; font-variant-numeric: lining-nums; }
b { font-size: 20px; }
p { min-height: 63px; margin: 6px 0 0; font-size: 15px; line-height: 1.4; }`,
    campos,
  ), x, 88, 54, 88);

const arcos = `par(bg = "#fff4dc", mar = rep(0, 4), xaxs = "i", yaxs = "i")
plot(NULL, xlim = c(0, 210), ylim = c(0, 150), axes = FALSE, ann = FALSE)
arco <- function(x, largura, altura, cor) {
  a <- seq(0, pi, length.out = 180)
  r <- largura / 2
  polygon(c(x, x + r - r * cos(a), x + largura), c(-2, altura - r + r * sin(a), -2), col = cor, border = NA)
}
altura <- c(104, 136, 118, 146, 98)
for (i in 1:5) {
  x <- 42 * (i - 1)
  arco(x, 42, altura[i], c("#f99953", "#8a2a16")[1 + i %% 2])
  arco(x + 7, 28, altura[i] - 19, c("#8a2a16", "#f6c98f")[1 + i %% 2])
  arco(x + 14, 14, altura[i] - 40, "#fff4dc")
}`;
const cronograma = `par(bg = "white", mar = rep(0, 4), xaxs = "i", yaxs = "i")
plot(NULL, xlim = c(0, 6), ylim = c(0, 4), axes = FALSE, ann = FALSE)
abline(v = 0:6, col = "#e3c9a4")
text(0:5 + .08, 3.72, paste("Semana", 1:6), adj = 0, cex = 1.05, col = "#7a4a38")
rect(c(0, 1, 4), 2:0 + .42, c(1, 4, 6), 2:0 + 1.18, col = c("#f99953", "#8a2a16", "#f99953"), border = NA)
text(c(.1, 1.1, 4.1), 2:0 + .8, c("Visita", "Desenho", "Revisão"), adj = 0, font = 2, cex = 1.35, col = c("#3d1a10", "white", "#3d1a10"))`;

export const proposta = modelo('proposta', 'Proposta comercial', 'Escopo, prazos e investimento', 'Profissionais', () =>
  edicao(
    'Mapa da feira',
    [
      forma(PAPEL),
      linha('Proposta comercial 08', 16, TELHA, 18, 18, 90, { ...F, peso: 700 }),
      linha('Válida até 30 de abril de 2026', 16, TELHA, 18, 102, 90, { ...F, alinhamento: 'right' }),
      linha('Mapa da feira', 112, TELHA, 36, 16, 182, { ...S, espacamento: -0.035 }),
      linha('Sinalização para o mercado de bairro, da visita às placas prontas em seis semanas', 23, TINTA, 92, 18, 124, { ...F, entrelinha: 1.4 }),
      grafico(arcos, 0, 147, 210, 150),
    ],
    [
      ...pagina('2', 'O que você recebe'),
      corpo('A feira cresceu, e quem chega pela rua de trás não encontra a entrada. Vamos mapear as 36 bancas e criar uma sinalização que funcione de longe e de perto.', 18, 48, 150, 20),
      entrega({ quantos: '1', nome: 'mapa geral', detalhe: 'Todas as 36 bancas, por tipo de produto' }, 18, false),
      entrega({ quantos: '6', nome: 'placas', detalhe: 'Duas de entrada e quatro de direção' }, 78, true),
      entrega({ quantos: '2', nome: 'revisões', detalhe: 'Uma no desenho e outra na versão final' }, 138, false),
      fio(194, 18, 82), fio(194, 110, 82),
      titulinho('Está incluído', 18, 200, 82),
      corpo('Visita e contagem das bancas\nDesenho do mapa e das placas\nArquivos prontos para a gráfica\nAcompanhamento da impressão', 18, 211, 82, 17),
      titulinho('Fica por conta da feira', 110, 200, 82),
      corpo('Impressão das placas\nMontagem no local\nAutorização da prefeitura', 110, 211, 82, 17),
      corpo('Exemplo fictício.', 18, 262, 82, 13, APOIO),
    ],
    [
      ...pagina('3', 'Seis semanas, três etapas'),
      grafico(cronograma, 18, 52, 174, 82),
      ...(
        [
          ['Visita', 'Semana 1', 'Medimos os corredores, contamos as bancas e fotografamos as entradas em um dia de feira.', 'Você recebe a planta medida.'],
          ['Desenho', 'Semanas 2 a 4', 'Desenhamos o mapa e as placas e testamos a leitura a 5 e a 20 metros.', 'Você recebe o mapa na semana 3 e as placas na semana 4.'],
          ['Revisão', 'Semanas 5 e 6', 'Ajustamos o que você marcar e fechamos os arquivos com a gráfica.', 'Você recebe os arquivos finais.'],
        ] as const
      ).flatMap(([t, q, d, r], i) => {
        const y = 148 + i * 42;
        return [
          fio(y), linha(t, 27, TELHA, y + 3.5, 18, 50, S), linha(q, 15, APOIO, y + 18, 18, 50, F),
          corpo(d, 72, y + 5, 120), linha(r, 16.5, TELHA, y + 23, 72, 120, { ...F, peso: 700 }),
        ];
      }),
    ],
    [
      forma(PAPEL, 0, 0, 210, 168),
      ...pagina('4', 'Investimento'),
      em(peca('valor-da-proposta', '<div>{{valor}}</div>', `div { margin-left: -0.04em; font: 600 128px/1.25 'Playfair Display', serif; font-variant-numeric: lining-nums; letter-spacing: -0.035em; color: ${TELHA}; }`, { valor: 'R$ 5.000' }), 18, 36, 178),
      em(tabelaDe([['Etapa', 'Parte do total', 'Valor'], ['Visita', '24%', 'R$ 1.200'], ['Desenho', '60%', 'R$ 3.000'], ['Revisão e entrega', '16%', 'R$ 800'], ['Total', '100%', 'R$ 5.000']], TINTA, 18, 'DM Sans'), 18, 90, 174),
      titulinho('Pagamento', 18, 180, 82),
      corpo('40% na aprovação, R$ 2.000\n60% na entrega final, R$ 3.000', 18, 190, 82),
      titulinho('Validade', 110, 180, 82),
      corpo('O valor vale até 30 de abril de 2026. Uma terceira revisão é cobrada à parte.', 110, 190, 82),
      fio(222),
      titulinho('Aceite', 18, 229, 174),
      forma(TINTA, 18, 262, 82, 0.4), forma(TINTA, 110, 262, 82, 0.4),
      linha('Nome e assinatura', 14, APOIO, 264, 18, 82, F), linha('Data', 14, APOIO, 264, 110, 82, F),
    ],
  ),
);
