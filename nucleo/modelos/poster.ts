import { edicao, forma, grafico, letreiro, linha, modelo } from './comum';

const noite = '#071b2a',
  gelo = '#defbef';
const correnteza = `set.seed(23)
par(bg="#f3e9da",mar=rep(0,4),xaxs="i",yaxs="i")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,180),ylim=c(0,206))
n <- 1400
x <- runif(n,-10,190)
y <- runif(n,-10,216)
cor <- c("#3a1d2e","#96341f","#dd6b3d","#efb366","#3f7672")[pmin(5,pmax(1,round(1+4*y/206+rnorm(n,0,.6))))]
esp <- runif(n,.6,4)
for(i in 1:40){
  a <- 1.5*sin(x/38)+1.4*cos(y/31)+.6*sin((x+y)/22)
  nx <- x+1.9*cos(a)
  ny <- y+1.9*sin(a)
  segments(x,y,nx,ny,col=cor,lwd=esp)
  x <- nx
  y <- ny
}`;
const receita = `a <- -1.4;  b <- 1.6
c <-  1.0;  d <- 0.7

for (i in 1:300) {
  novo <- sin(a*y) + c*cos(a*x)
  y    <- sin(b*x) + d*cos(b*y)
  x    <- novo
}`;
const poeira = `set.seed(9)
par(bg="#140b26",mar=rep(0,4),xaxs="i",yaxs="i")
n <- 4000
x <- runif(n,-1,1)
y <- runif(n,-1,1)
w <- 720
h <- 600
conta <- numeric(w*h)
for(i in 1:170){
  novo <- sin(-1.4*y)+cos(-1.4*x)
  y <- sin(1.6*x)+.7*cos(1.6*y)
  x <- novo
  if(i>20) {
    k <- 1+pmin(w-1,floor((x+2.1)/4.2*w))+w*pmin(h-1,floor((y+1.8)/3.6*h))
    conta <- conta+tabulate(k,w*h)
  }
}
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,1),ylim=c(0,1))
z <- matrix(log1p(conta),w,h)
image(seq(0,1,length.out=w),seq(0,1,length.out=h),z,add=TRUE,useRaster=TRUE,
      col=colorRampPalette(c("#140b26","#5b2a86","#e2507a","#ffb38a","#fff6e6"))(200))`;

export const poster = modelo(
  'poster',
  'Pôster de arte generativa',
  'Série de três desenhos em R',
  'Artísticos',
  () =>
    edicao('Maré orbital', [
      forma(noite),
      linha('ESTUDO DE CURVAS', 14, gelo, 15, 15, 95, { fonte: 'JetBrains Mono' }),
      linha('SÉRIE   /   1 de 3', 14, gelo, 15, 115, 80, { alinhamento: 'right', fonte: 'JetBrains Mono' }),
      grafico(
        `set.seed(71)
par(bg="#071b2a",mar=rep(0,4))
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-1.7,1.7),ylim=c(-1.7,1.7),asp=1)
t <- seq(0,2*pi,length.out=720)
fase <- runif(1,0,pi)
cores <- colorRampPalette(c("#34b9bc","#defbef","#ff996a"))(145)
for (i in 1:145) {
  u <- i/145
  raio <- .52+.68*u+.29*cos(3*t+6*u+fase)+.11*sin(7*t-5*u)
  lines(raio*cos(t)+.17*sin(7*u), raio*sin(t),col=cores[i],lwd=.85)
}`,
        3,
        34,
        204,
        204,
      ),
      linha('Maré orbital', 66, gelo, 240, 15, 180, { fonte: 'Newsreader Display', italico: true }),
      linha('145 voltas    /    Semente 71    /    Desenho em R', 14, '#ffb38a', 269, 15, 180, {
        fonte: 'JetBrains Mono',
      }),
    ], [
      forma('#f3e9da'),
      linha('ESTUDO DE CAMPO', 14, '#3a1d2e', 15, 15, 95, { fonte: 'JetBrains Mono' }),
      linha('SÉRIE   /   2 de 3', 14, '#3a1d2e', 15, 115, 80, { alinhamento: 'right', fonte: 'JetBrains Mono' }),
      grafico(correnteza, 15, 30, 180, 206),
      linha('Correnteza', 66, '#3a1d2e', 240, 15, 180, { fonte: 'Newsreader Display', italico: true }),
      linha('1.400 linhas    /    Semente 23    /    Desenho em R', 14, '#96341f', 269, 15, 180, { fonte: 'JetBrains Mono' }),
    ], [
      forma('#140b26'),
      linha('ESTUDO DE ATRATOR', 14, '#ffe9d2', 15, 15, 95, { fonte: 'JetBrains Mono' }),
      linha('SÉRIE   /   3 de 3', 14, '#ffe9d2', 15, 115, 80, { alinhamento: 'right', fonte: 'JetBrains Mono' }),
      grafico(poeira, 15, 28, 180, 150),
      linha('Poeira', 60, '#ffe9d2', 181, 15, 80, { fonte: 'Newsreader Display', italico: true }),
      linha('Cada ponto calcula o próximo. Repetida 600 mil vezes, a conta vira desenho.', 18, '#ffe9d2', 208, 15, 68),
      linha('Troque os quatro números e veja surgir outra forma.', 18, '#ffb38a', 238, 15, 68),
      linha('4 números    /    Semente 9    /    Desenho em R', 14, '#ffb38a', 269, 15, 180, { fonte: 'JetBrains Mono' }),
      letreiro(receita, 92, 188, 103, "font:15px/1.6 'JetBrains Mono',monospace;white-space:pre;color:#ffe9d2;background:#241640;border-left:3px solid #ffb38a;padding:14px 16px;"),
    ]),
);
