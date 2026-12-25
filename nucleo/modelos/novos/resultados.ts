import { ICONES, R, REDONDA, TITULO, caixa, chip, em, fio, foto, icone, letrado, novo, peca } from './base';

const t = letrado('Inter');

const preto = '#0b0d0f', branco = '#f4f6f7', gelo = '#cde8f1', azul = '#7fa9c4', grafite = '#2f3336', cinza = '#53595d', claro = '#aeb6bb';

export const resultados = novo({
  chave: 'resultados',
  nome: 'Resultados do semestre',
  descricao: 'Destaques, receita e próximos passos',
  grupo: 'Profissionais',
  para: 'apresentar resultados em uma reunião',
  cores: { papel: branco, tinta: preto, destaque: gelo, cartao: azul },
  paginas: ['Capa com três números', 'Destaques e receita por mês', 'Receita por ano e clientes', 'Quatro entregas do próximo semestre'],
  deitado: true,
  folhas: () => [
    [
      foto('discos-gelo', 0, 0, 297, 210, 'Esfera abstrata feita de discos metálicos'),
      t('Lume Energia', 12, 11, 60, 12.5, branco, { peso: 600 }), t('Reunião de resultados', 92, 11, 60, 12.5, claro), t('Julho de 2026', 225, 11, 60, 12.5, claro, { alinhamento: 'right' }),
      chip('1º semestre de 2026', 12, 84, 60, preto, gelo, 13),
      t('Resultados\ndo semestre', 9, 97, 190, 122, branco, TITULO),
      fio('#4a5359', 12, 180, 273),
      ...[['R$ 4,4 mi', 'de receita'], ['+22%', 'sobre o semestre anterior'], ['87%', 'renovaram o contrato']].flatMap(([v, l], i) => [
        t(v!, 12 + i * 62, 184.5, 56, 26, branco, { peso: 500, espacamento: -0.045, entrelinha: 1.15 }), t(l!, 12 + i * 62, 194.5, 58, 12, claro)]),
      icone(ICONES.seta, 275, 187, 10, gelo, 1.3),
    ],
    [
      caixa(preto, 0, 0, 297, 210), caixa(branco, 7, 7, 149, 196, 26),
      t('Nossos\ndestaques', 13, 14, 140, 104, preto, TITULO), chip('1º semestre', 15.5, 74, 60, preto, '', 13),
      t('O crescimento veio de contratos menores e mais longos. A carteira ficou menos dependente dos três maiores clientes.', 15.5, 92, 118, 17, preto, { entrelinha: 1.42, espacamento: -0.015 }),
      R(`receita <- c(610,655,690,742,818,885)
mes <- c("jan","fev","mar","abr","mai","jun")
# desenho
v <- receita; piso <- min(v)-.45*diff(range(v)); teto <- max(v)+.17*diff(range(v))
par(bg="#f4f6f7",mar=c(1.7,.3,1.4,.3),xaxs="i")
plot.new()
plot.window(c(.7,6.3),c(piso,teto))
s <- spline(1:6,v,n=200)
tom <- colorRampPalette(c("#a9cfdf","#f4f6f7"))(80)
for(k in 1:80) polygon(c(s$x,rev(s$x)),c(piso+(s$y-piso)*(1-(k-1)/80),rep(piso,200)),col=tom[k],border=NA)
lines(s,lwd=2.6,col="#0b0d0f")
points(1:6,v,pch=21,bg=c(rep("#f4f6f7",5),"#0b0d0f"),col="#0b0d0f",cex=1.5,lwd=2)
text(1:6,v+.15*diff(range(v)),v,cex=1,font=c(1,1,1,1,1,2),col="#0b0d0f",xpd=NA)
mtext(mes,side=1,at=1:6,line=.5,cex=.95,col="#53595d")`, 13, 134, 137, 62),
      t('Receita por mês, em milhares de reais', 15.5, 127, 100, 12, cinza),
      ...([
        ['R$ 4,4 mi', 'de receita, 22% acima do semestre anterior', ICONES.sobe, gelo, preto, '#33444c'],
        ['4,1 mil', 'clientes ativos em 30 de junho', ICONES.pessoa, grafite, branco, '#c5ccd0'],
        ['5', 'estados atendidos, dois deles novos', ICONES.lugar, grafite, branco, '#c5ccd0'],
        ['87%', 'dos contratos renovados no vencimento', ICONES.volta, gelo, preto, '#33444c'],
      ] as const).flatMap(([v, l, ic, fundo, cor, fraco], i) => {
        const x = 160 + (i % 2) * 66.5, y = 7 + Math.floor(i / 2) * 99.5;
        return [caixa(fundo, x, y, 63.5, 96.5, 24), icone(ic, x + 6, y + 6.5, 10, cor, 1.3), t(v, x + 6, y + 57, 56, i === 2 ? 42 : 42, cor, { peso: 500, espacamento: -0.055, entrelinha: 1.05 }), t(l, x + 6.3, y + 71.5, 50, 13, fraco, { entrelinha: 1.4 })];
      }),
    ],
    [
      caixa(branco, 0, 0, 297, 210), caixa(preto, 7, 7, 183, 196, 26),
      R(`receita <- c(3.6,5.2,7.3,9.4)
ano <- 2023:2026
# desenho
${REDONDA}
v <- receita
par(bg="#0b0d0f",mar=c(2.4,0,1.6,0),xaxs="i",yaxs="i")
plot.new()
plot.window(c(.48,4.52),c(0,max(v)*1.02))
cor <- c("#f4f6f7","#cde8f1","#a3c8da","#7fa9c4")
for(i in 1:4) redonda(i,.9,v[i],cor[i])
text(1:4,v-.1*max(v),format(v,decimal.mark=","),cex=1.75,col="#0b0d0f")
mtext(ano,side=1,at=1:4,line=1,cex=1.1,col="#f4f6f7")`, 72, 20, 112, 178),
      t('Receita\npor ano', 13, 14, 90, 88, branco, TITULO), chip('em milhões de reais', 15.5, 66, 60, branco, '', 13),
      t('Os três primeiros anos já fecharam. 2026 soma o semestre fechado e a previsão até dezembro.', 15.5, 172, 50, 13, claro, { entrelinha: 1.45 }),
      caixa(gelo, 193.5, 7, 96.5, 96.5, 26), t('4,1 mil', 199.5, 12.5, 60, 48, preto, { peso: 500, espacamento: -0.055, entrelinha: 1.05 }), t('clientes. Cada figura vale 50.', 200, 27.5, 80, 13, '#33444c'),
      R(`antigos <- 67
chegaram <- 15
# desenho
par(bg="#cde8f1",mar=rep(0,4))
plot.new()
plot.window(c(.4,17.6),c(5.7,.35))
n <- antigos+chegaram
x <- (seq_len(85)-1)%%17+1
y <- (seq_len(85)-1)%/%17+1
cor <- ifelse(seq_len(85)<=antigos,"#0b0d0f",ifelse(seq_len(85)<=n,"#4f86a6",NA))
points(x,y-.26,pch=16,cex=1.05,col=cor)
segments(x,y+.03,x,y+.32,lwd=6.2,lend=0,col=cor)`, 199, 40, 85.5, 48),
      em(peca('legenda', '<p><i class="a"></i>{{antes}}<i class="b"></i>{{agora}}</p>', `p {margin: 0; display: flex; align-items: center; gap: 7px; white-space: nowrap; font: 500 12px/1.2 Inter, sans-serif; color: ${preto};} i {flex: none; width: 10px; height: 10px; border-radius: 50%; background: ${preto};} .b {background: #4f86a6; margin-left: 14px;}`, { antes: 'já eram clientes', agora: '750 chegaram neste semestre' }), 200, 92, 86),
      foto('ondas-gelo', 193.5, 106.5, 96.5, 96.5, 'Ondas abstratas em tons de gelo', 26),
      caixa(branco, 199.5, 162, 60, 35, 20), t('R$ 9,4 mi', 205, 167, 52, 34, preto, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('é a previsão para 2026, com 29% de alta', 205.3, 179, 48, 12.5, cinza, { entrelinha: 1.4 }),
    ],
    [
      caixa(gelo, 0, 0, 297, 210),
      t('O próximo\nsemestre', 10, 12, 170, 122, preto, TITULO),
      t('Quatro entregas, uma por vez. Cada coluna só começa quando a anterior termina.', 13.5, 84, 62, 14, '#33444c', { entrelinha: 1.45 }),
      ...([
        ['Agosto', 'Abrir a filial do Recife', '6 pessoas', 84, branco, preto, cinza],
        ['Outubro', 'Lançar o plano para condomínios', '40 contratos', 112, azul, preto, preto],
        ['Novembro', 'Trocar o sistema de cobrança', '−3 dias', 143, grafite, branco, '#c5ccd0'],
        ['Dezembro', 'Fechar o ano com a meta batida', 'R$ 9,4 mi', 178, preto, branco, claro],
      ] as const).flatMap(([mes, d, v, h, fundo, cor, fraco], i) => {
        const x = 7 + i * 71.5, y = 203 - h;
        return [caixa(fundo, x, y, 68.5, h, 26), t(mes, x + 6.5, y + 6.5, 40, 13, fraco, { peso: 500 }), t('0' + (i + 1), x + 42, y + 6.5, 20, 13, fraco, { alinhamento: 'right', peso: 500 }),
          t(d, x + 6.5, y + 15, 56, 23, cor, { peso: 500, espacamento: -0.035, entrelinha: 1.2 }), t(v, x + 6.3, 182, 62, 36, cor, { peso: 500, espacamento: -0.055, entrelinha: 1.1 })];
      }),
    ],
  ],
});
