import { edicao, forma, grafico, linha, manchete, modelo, prancha } from './comum';

const azul = '#10225d',
  rosa = '#ffbca8';
const volume = `par(bg="#10225d",mar=rep(0,4),xaxs="i")
set.seed(18)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(18.8,23.2),ylim=c(-1.45,1))
t <- seq(19.02,22.98,length.out=170)
nivel <- ifelse(t<20.5,.28,ifelse(t<21,.08,ifelse(t<21.67,.5,ifelse(t<22.33,.72,.95))))
v <- nivel*runif(170,.55,1)
segments(t,-v,t,v,lwd=3,col=ifelse(t<21,"#ffbca8","#fff0ba"))
text(19:23,-1.28,paste0(19:23,"h"),col="white",cex=1.7)`;
const mapa = `azul <- "#10225d"
x <- seq(0,210,length.out=300)
polygon(c(x,rev(x)),c(76+10*sin(x/34),rev(98+10*sin(x/34))),col="#5b86c9",border=NA)
ruas <- function(cor,l){
  segments(c(0,0,0),c(126,176,214),c(210,210,210),c(118,166,222),col=cor,lwd=l)
  segments(c(24,92,182),c(72,72,72),c(30,98,176),c(224,224,224),col=cor,lwd=l)
}
ruas("#ffbca8",20)
ruas("#fff6e4",13)
t <- seq(0,2*pi,length.out=200)
for(i in 5:1) polygon(136+(16+i*5)*cos(t),142+(16+i*5)*sin(t),border=azul,lwd=1.5)
rect(106,130,166,154,col=azul,border=NA)
lines(c(28.5,97,97,106),c(173,170,146,146),col="#d8402b",lwd=5,lty=2)
polygon(28.5+6*cos(t),173+6*sin(t),col="#d8402b",border="white",lwd=3)
rect(0,226,210,297,col="#ffbca8",border=NA)`;

export const cartaz = modelo('cartaz', 'Cartaz de evento', 'Cartaz, programa e mapa', 'Artísticos', () =>
  edicao('Som aberto', [
    forma('linear-gradient(160deg, #fff0ba 0%, #ffbca8 75%)'),
    linha('MOSTRA DE SOM    /    EVENTO FICTÍCIO', 16, azul, 15),
    manchete('Som aberto', 90, azul, 30),
    forma(azul, 18, 85, 174, 1),
    forma(azul, 18, 99, 130, 130, true),
    forma(azul, 153, 99, 39, 39, true),
    forma(azul, 153, 144.5, 39, 39),
    forma(azul, 153, 190, 39, 39),
    grafico(
      `par(bg="#10225d", mar=rep(0,4))
plot.new()
plot.window(c(-1,1),c(-1,1))
t <- seq(-1,1,length.out=400)
for(i in 1:36){
  y <- sin(6*t+i/9)*(1-t^2)*.84
  lines(t,y,col=if(i%%6==0) "#fff0ba" else "#ffbca8",lwd=1.3)
}`,
      33,
      129,
      100,
      70,
    ),
    linha('18', 40, rosa, 111, 153, 39, { alinhamento: 'center', negrito: true }),
    linha('jul', 40, rosa, 156, 153, 39, { alinhamento: 'center', negrito: true }),
    linha('19h', 40, rosa, 202, 153, 39, { alinhamento: 'center', negrito: true }),
    linha('Galpão da Lua    /    Entrada livre', 28, azul, 247, 18, 174, { negrito: true }),
    linha('Oficina de síntese às 19h e concerto às 21h. Leve fones.', 17, azul, 266),
  ], [
    forma(azul),
    linha('MOSTRA DE SOM    /    18 JUL', 16, rosa, 15),
    manchete('Quem toca', 90, '#fff0ba', 26),
    ...(
      [
        ['19h', 'Oficina de síntese', 'Monte um timbre do zero, sem experiência.'],
        ['21h', 'Marola Modular', 'Ondas lentas, tocadas em dois teclados.'],
        ['21h40', 'Duo Casca', 'Madeira, pele e um gravador de rolo.'],
        ['22h20', 'Lia Norte', 'Voz em camadas para fechar a noite.'],
      ] as const
    ).flatMap(([h, n, d], i) => [
      forma(rosa, 18, 72 + i * 32, 174, 0.4),
      linha(h, 32, '#fff0ba', 77 + i * 32, 18, 44, { negrito: true }),
      linha(n, 30, rosa, 77 + i * 32, 66, 126, { negrito: true }),
      linha(d, 18, '#ffffff', 90 + i * 32, 66, 126),
    ]),
    linha('O volume da noite', 25, '#fff0ba', 208, 18, 174, { negrito: true }),
    grafico(volume, 18, 220, 174, 50),
    linha('Artistas e horários fictícios. A noite termina às 23h.', 16, rosa, 276),
  ], [
    ...prancha('#ffe3c4', mapa),
    linha('MOSTRA DE SOM    /    COMO CHEGAR', 16, azul, 15),
    manchete('Siga o som', 90, azul, 24),
    linha('Galpão da Lua', 24, '#fff0ba', 137, 106, 60, { negrito: true, alinhamento: 'center' }),
    linha('Estação Doca', 19, azul, 188, 38, 50, { negrito: true }),
    linha('Rio', 22, '#0a1433', 72, 148, 30, { italico: true }),
    ...(
      [
        ['A pé', 'Oito minutos desde a estação Doca, em rua plana.'],
        ['De bicicleta', 'Há 40 vagas cobertas ao lado da entrada.'],
        ['Acesso', 'Entrada sem degraus e banheiro adaptado.'],
      ] as const
    ).flatMap(([t, d], i) => [
      linha(t, 23, azul, 234, 18 + i * 60, 54, { negrito: true }),
      linha(d, 17, azul, 245, 18 + i * 60, 54),
    ]),
    linha('Mapa ilustrativo de um lugar fictício.', 16, azul, 276),
  ]),
  'Poppins',
);
