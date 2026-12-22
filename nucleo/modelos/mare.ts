import { edicao, forma, grafico, letreiro, linha, modelo, prancha } from './comum';

const fundo = '#031142',
  gelo = '#59ffff',
  branco = '#ffffff';
const mergulho = `set.seed(85)
azul <- "#0743f9"
ciano <- "#43ffff"
polygon(c(0,210,210,0),c(55,0,125,229),col=azul,border=NA)
for(i in 1:28) {
  x <- runif(1,-90,190)
  polygon(c(x,x+runif(1,1,24),x+115),c(0,0,239),col="#67ffff10",border=NA)
}
disco <- function(x,y,r,cor,borda=NA) {
  t <- seq(0,2*pi,length.out=240)
  polygon(x+r*cos(t),y+r*sin(t),col=cor,border=borda)
}
for(i in 12:1) disco(145,78,48+i,"#66ffff0c")
disco(145,78,48,"#ecffff")
for(i in 1:160){
  a <- runif(1,0,2*pi)
  r <- runif(1,0,42)
  disco(145+r*cos(a),78+r*sin(a),runif(1,.3,5),"#61dfff20")
}
x <- seq(0,210,length.out=600)
for(i in 1:9) {
  y <- 146-.38*x+5*sin(x/15+i)+i*6
  polygon(c(x,210,0),c(y,297,297),col="#00289955",border=NA)
  lines(x,y,col="#36faff88")
}
for(i in 1:190){
  y <- runif(1,101,164)
  x <- rnorm(1,146,16)
  segments(x,y,x+runif(1,1,17),y-1,col="#9effff88",lwd=runif(1,1,5))
}
for(i in 1:65){
  x <- runif(1,0,210)
  y <- runif(1,20,297)
  r <- rexp(1,.45)
  disco(x,y,r,"#50ffff19","#84ffff99")
  disco(x-r*.35,y-r*.55,r*.18,"#ffffffcc")
}
faixa <- function(y,h,cor) polygon(c(0,210,210,0),y+c(0,-37,-37+h,h),col=cor,border=NA)
faixa(167,7,ciano)
faixa(174,84,"#031142")
faixa(254,14,azul)
faixa(271,1,ciano)
polygon(c(16,26,23,13),c(41,39,51,53),col="#ff214c",border=NA)`;

const temperatura = `par(bg="#031142",mar=rep(0,4),xaxs="i",yaxs="i")
v <- c(-173,127)
plot.new()
plot.window(c(-210,210),c(0,3))
abline(v=seq(-150,150,50),col="#19408b")
rect(0,c(1.75,.55),v,c(2.45,1.25),col=c("#59ffff","#217bff"),border=NA)
abline(v=0,col="white",lwd=2)
text(c(12,-183),c(2.1,.9),c("Escuro   -173 °C","Sol   +127 °C"),adj=c(0,.5),col="white",font=2,cex=1.3)`;

const fases = `text(214,44,"LUA",cex=15,font=2,srt=10,adj=c(1,.5),col="#0a2470")
polygon(c(0,210,210,0),c(88,51,58,95),col="#0743f9",border=NA)
polygon(c(0,210,210,0),c(97,60,61,98),col="#59ffff",border=NA)
polygon(c(0,210,210,0),c(99,76,250,268),col="#04185a",border=NA)
t <- seq(-pi/2,pi/2,length.out=80)
lua <- function(x,y,r,f){
  g <- seq(0,2*pi,length.out=120)
  polygon(x+r*cos(g),y+r*sin(g),col="#0b2f9c",border="#2f6bff")
  k <- cos(2*pi*f)
  lado <- if(f<.5) -1 else 1
  polygon(x+lado*r*c(cos(t),rev(cos(t))*k),y+r*c(sin(t),rev(sin(t))),col="#ecffff",border=NA)
}
text(27+0:6*26,105,c("DOM","SEG","TER","QUA","QUI","SEX","SÁB"),col="#59ffff",font=2,cex=.95)
for(d in 1:30){
  x <- 27+((d-1)%%7)*26
  y <- 121+((d-1)%/%7)*28.5
  marco <- d %in% c(1,8,16,23)
  if(marco) polygon(x+c(-10,14,10,-14),y+c(-12,-12,17,17),col=if(d==16) "#ff214c" else "#0743f9",border=NA)
  lua(x,y,8,(d-1)/29.53)
  text(x,y+12.6,d,col="white",font=if(marco) 2 else 1,cex=1)
}`;
const submersa = `disco <- function(x,y,r,cor,borda=NA) {
  g <- seq(0,2*pi,length.out=160)
  polygon(x+r*cos(g),y+r*sin(g),col=cor,border=borda)
}
set.seed(41)
for(i in 1:22) {
  x <- runif(1,-60,190)
  polygon(c(x,x+runif(1,2,20),x+95),c(0,0,230),col="#67ffff12",border=NA)
}
dia <- seq(1,30,length.out=600)
luz <- 50*(1-cos(2*pi*(dia-1)/29.53))
px <- 18+174*(dia-1)/29
py <- function(p) 180-.9*p
for(p in c(0,50,100)) {
  segments(18,py(p),192,py(p),col="#8fc2ff",lty=3)
  if(p>0) text(18,py(p)-3,paste0(p,"%"),col="white",adj=0,cex=1.1)
}
for(i in 0:14) {
  y <- py(luz)+i*8+3*sin(px/13+i)*(i>0)
  polygon(c(0,px,210,210,0),c(y[1],y,y[600],297,297),col="#03114220",border=NA)
}
lines(px,py(luz),col="#59ffff",lwd=5)
for(d in c(1,8,16,23,30)){
  x <- 18+174*(d-1)/29
  y <- py(50*(1-cos(2*pi*(d-1)/29.53)))
  disco(x,y,if(d==16) 8 else 3.2,"#ecffff","#59ffff")
  text(x,190,d,col="white",font=2,cex=1.1)
}
text(105,198,"Dia do mês",col="white",cex=1)
polygon(c(0,210,210,0),c(214,205,297,297),col="#031142",border=NA)
polygon(c(0,210,210,0),c(212,203,205,214),col="#59ffff",border=NA)
for(i in 1:46) disco(runif(1,0,210),runif(1,205,297),rexp(1,.8),"#50ffff10","#84ffff55")`;

export const mare = modelo('mare', 'Maré da meia-noite', 'Atlas lunar em quatro páginas', 'Artísticos', () =>
  edicao(
    'Maré da meia-noite',
    [
      ...prancha(fundo, mergulho),
      linha('ATLAS LUNAR    /    01', 16, branco, 15),
      letreiro(
        'MARÉ',
        9,
        145,
        192,
        'font:700 168px/1 Inter;letter-spacing:-.08em;color:white;padding:12px;transform:rotate(-10deg) skewX(-10deg);',
        17,
      ),
      letreiro(
        'DA MEIA-NOITE',
        11,
        197,
        188,
        'font:700 78px/1 Inter;letter-spacing:-.065em;color:#59ffff;padding:8px;transform:rotate(-10deg);',
        17,
      ),
      linha('Luz e sombra na superfície da Lua', 21, branco, 275),
    ],
    [
      forma(fundo),
      linha('ATLAS LUNAR    /    02', 16, gelo, 16),
      letreiro(
        'DOIS EXTREMOS',
        16,
        26,
        190,
        'font:700 70px/1.1 Inter;letter-spacing:-.07em;color:white;transform:skewX(-10deg);',
        3,
      ),
      ...[
        '01    /    Raio aproximado     1.740 km',
        '02    /    Distância média     384.400 km',
        '03    /    Variação térmica     300 °C',
      ].map((t, i) =>
        letreiro(
          t,
          12 + i * 8,
          57 + i * 26,
          160,
          `font:700 24px/1.2 Inter;padding:18px 32px;background:${i === 2 ? gelo : '#073aec'};color:${i === 2 ? fundo : branco};clip-path:polygon(5% 0,100% 0,95% 100%,0 100%);transform:rotate(-3deg);`,
          5,
        ),
      ),
      linha('Temperatura na superfície', 29, branco, 151, 18, 174, { negrito: true }),
      grafico(temperatura, 12, 170, 186, 61),
      linha(
        'Quase sem atmosfera para reter calor, a Lua esfria muito quando a superfície deixa de receber luz solar.',
        20,
        branco,
        241,
      ),
      linha('Fonte    /    NASA Science, Moon Facts', 16, gelo, 274),
    ],
    [
      ...prancha(fundo, fases),
      linha('ATLAS LUNAR    /    03', 16, gelo, 16),
      letreiro(
        'UM MÊS DE LUA',
        16,
        26,
        190,
        'font:700 70px/1.1 Inter;letter-spacing:-.07em;color:white;transform:skewX(-10deg);',
        3,
      ),
      linha('Calendário fictício, visto do hemisfério sul', 19, branco, 58),
      ...['01   Nova', '08   Crescente', '16   Cheia', '23   Minguante'].map((t, i) =>
        letreiro(
          t,
          16 + i * 45,
          254,
          44,
          `font:700 18px/1.2 Inter;padding:11px 14px;text-align:center;background:${i === 2 ? gelo : '#073aec'};color:${i === 2 ? fundo : branco};clip-path:polygon(8% 0,100% 0,92% 100%,0 100%);`,
        ),
      ),
      linha('O ciclo completo, de uma Lua nova até a seguinte, leva cerca de 29,5 dias.', 17, gelo, 274),
    ],
    [
      ...prancha('#0743f9', submersa),
      linha('ATLAS LUNAR    /    04', 16, branco, 16),
      letreiro(
        'LUZ EM MARÉ',
        16,
        26,
        190,
        'font:700 84px/1.1 Inter;letter-spacing:-.07em;color:white;transform:skewX(-10deg);',
        3,
      ),
      linha('Parte iluminada da Lua ao longo do mês', 22, branco, 62, 18, 174, { negrito: true }),
      ...(
        [
          ['8,4', 'dias até o quarto crescente'],
          ['100%', 'de luz no dia 16'],
          ['29,5', 'dias em um ciclo'],
        ] as const
      ).flatMap(([n, t], i) => [
        linha(n, 48, i === 1 ? gelo : branco, 214, 18 + i * 60, 54, { negrito: true }),
        linha(t, 17, branco, 236, 18 + i * 60, 50),
      ]),
      linha('A luz sobe devagar, enche o céu no meio do mês e recua até sumir.', 20, gelo, 262),
    ],
  ),
);
