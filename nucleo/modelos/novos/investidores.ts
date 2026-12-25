import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo } from './base';

const papel = '#f4e8d6', tinta = '#24130a', laranja = '#ff7a1a', cartao = '#ead7bc', cinza = '#75604f';
const t = letrado('DM Sans');
const T = { ...TITULO, espacamento: -0.055 };
const pe = (n: string, cor = tinta) => [t('Volta Bateria', 12, 195, 60, 12.5, cor, { peso: 600 }), t('Rodada semente, 2026', 110, 195, 80, 12.5, cor), t(n, 255, 195, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];

export const investidores = novo({
  chave: 'investidores',
  nome: 'Conversa com investidores',
  descricao: 'Problema, mercado, tração e pedido',
  grupo: 'Profissionais',
  para: 'pedir investimento para uma empresa nova',
  cores: { papel, tinta, destaque: laranja, cartao },
  paginas: ['Capa com aros laranja', 'O problema em três números', 'O tamanho do mercado', 'Tração e pedido'],
  deitado: true,
  folhas: () => [
    [
      caixa(papel, 0, 0, 297, 210), foto('aros-laranja', 124, 8, 165, 180, 'Aros laranja encaixados, girando', 26),
      t('Bateria\nque\nvolta', 10, 12, 112, 118, tinta, T), t('Coletamos baterias usadas de bicicletas elétricas e devolvemos energia para comércios.', 12, 116, 92, 20, tinta, { entrelinha: 1.4, espacamento: -0.015 }),
      chip('Pedido: R$ 6 mi', 12, 152, 60, papel, tinta, 15, 'DM Sans'), t('Dados fictícios', 12, 171, 60, 12.5, cinza), ...pe('1'),
    ],
    [
      caixa(tinta, 0, 0, 297, 210), t('A bateria morre\npara a bicicleta,\nmas não para a loja', 10.5, 11, 280, 92, papel, T),
      ...([['70%', 'da carga ainda está lá quando a bateria é trocada', papel, tinta], ['410 mil', 'baterias saem de uso por ano no país', cartao, tinta], ['4%', 'têm destino certo. O resto fica em garagem ou vai para o lixo', laranja, tinta]] as const).flatMap(([a, b, f, c], i) => { const x = 8 + i * 94.6; return [caixa(f, x, 102, 91.8, 86, 26), t(a, x + 7, 109, 84, 90, c, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t(b, x + 8, 146, 70, 17, c, { entrelinha: 1.4 })]; }), ...pe('2', papel),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Um mercado de\nR$ 4,8 bilhões', 10.5, 11, 200, 80, tinta, T),
      R(`mercado <- c(4800,1300,160)
nome <- c("Energia reserva para comércio no Brasil","Lojas até 300 m² nas capitais","Nossa meta para 2029")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,273),c(0,134))
r <- 128*sqrt(mercado/max(mercado)); a <- seq(0,pi,length.out=300); cor <- c("${cartao}","#ffb27a","${laranja}")
for(i in 1:3) polygon(134+r[1]-r[i]+r[i]*cos(a)-0,1+r[i]*sin(a),col=cor[i],border=NA)
segments(0,1,273,1,col="${tinta}",lwd=2)
y <- c(98,60,24); px <- 134+r[1]-r-0; brl <- function(v) if(v>=1000) paste("R$",format(v/1000,nsmall=1,decimal.mark=","),"bi") else paste("R$",v,"mi")
for(i in 1:3){ h <- pmin(y[i]-1,r[i]*.98); xx <- px[i]-sqrt(pmax(0,r[i]^2-h^2)); segments(0,y[i]-8,if(i==3) px[i]-r[i]*.95 else xx,y[i]-8,col="${tinta}",lwd=1)
  text(0,y[i]+2,brl(mercado[i]),adj=c(0,.5),cex=2.6,font=1,col="${tinta}"); text(0,y[i]-14,nome[i],adj=c(0,.5),cex=1.15,col="${cinza}") }`, 12, 54, 273, 134), ...pe('3'),
    ],
    [
      caixa(laranja, 0, 0, 297, 210), caixa(papel, 8, 8, 176, 180, 26), t('Dez meses de rua', 15.5, 15, 160, 60, tinta, T),
      R(`receita <- c(6,9,14,19,28,37,49,66,84,108)
mes <- c("mar","abr","mai","jun","jul","ago","set","out","nov","dez")
# desenho
par(bg="${papel}",mar=c(1.8,0,0,0),xaxs="i",yaxs="i")
n <- length(receita); m <- max(receita); plot.new(); plot.window(c(0,n),c(0,m*1.14))
u <- par("usr"); p <- par("pin"); k <- (u[4]/p[2])/(u[2]/p[1]); a <- seq(0,pi,length.out=50)
for(i in 1:n){ w <- .42; h <- receita[i]; topo <- min(h,w*k); polygon(i-.5+c(w*cos(a),-w,w),c(h-topo+topo*sin(a),0,0),col=colorRampPalette(c("#e3c7a0","${laranja}"))(n)[i],border=NA); text(i-.5,h+m*.05,h,cex=1.35,font=2,col="${tinta}") }
mtext(mes,1,line=.4,at=1:n-.5,cex=1,col="${cinza}")`, 16, 46, 160, 122), t('Receita por mês, em milhares de reais', 16, 172, 100, 13, cinza),
      caixa(tinta, 187, 8, 102, 88.5, 26), t('R$ 6 mi', 194, 14, 92, 88, laranja, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t('por 14% da empresa, para chegar a 900 lojas em 18 meses', 195, 50, 82, 17, papel, { entrelinha: 1.4 }), icone(ICONES.sobe, 273, 80, 9, papel),
      caixa(papel, 187, 99.5, 102, 88.5, 26), ...([['55%', 'fábrica'], ['30%', 'equipe'], ['15%', 'certificação']] as const).flatMap(([a, b], i) => [...(i ? [fio(cartao, 195, 104 + i * 27.5, 86, 0.6)] : []), t(a, 194.5, 107 + i * 27.5, 50, 44, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t(b, 236, 113 + i * 27.5, 45, 16, cinza, { alinhamento: 'right' })]), ...pe('4'),
    ],
  ],
});
