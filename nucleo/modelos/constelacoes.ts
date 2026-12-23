import { edicao, em, grafico, letreiro, linha, modelo, prancha, tabelaDe } from './comum';

const ouro = '#f5d596',
  noite = '#08162e';
const atlas = `set.seed(49)
ouro <- "#f5d596"
t <- seq(0,2*pi,length.out=721)
anel <- function(r,cor) lines(105+r*cos(t),145+r*sin(t),col=cor)
for(d in c(7,9)) rect(d,d,210-d,297-d,border=ouro)
for(r in c(84,86,90)) anel(r,ouro)
for(r in seq(14,70,14)) anel(r,"#43506a")
for(a in seq(0,2*pi,length.out=181)){
  r <- if(abs(sin(6*a))<.01) 0 else 86
  segments(105+r*cos(a),145+r*sin(a),105+90*cos(a),145+90*sin(a),
           col=if(r==0) "#43506a" else ouro)
}
a <- runif(1600,0,2*pi)
r <- sqrt(runif(1600))*83
points(105+r*cos(a),145+r*sin(a),pch=16,col="#e9f4ffba",cex=runif(1600,.04,.38))
astro <- function(x,y,tamanho){
  a <- 1:8*pi/4
  r <- rep(c(.19,1),4)*tamanho
  polygon(x+r*cos(a),y+r*sin(a),col=ouro,border=NA)
}
traco <- function(x,y){
  lines(x,y,col=ouro,lwd=1.5)
  for(i in seq_along(x)) astro(x[i],y[i],if(i==1) 7 else 3)
}
traco(c(101,71,59,84,101,118,145,160),c(137,120,144,156,137,108,99,125))
traco(c(64,86,102,122,136),c(191,179,201,185,195))
traco(c(148,166,153,129),c(157,143,131,150))
traco(c(93,73,90,113),c(90,81,74,81))
astro(39,262,4)
segments(117,262,130,262,col=ouro,lwd=2)`;

const cursiva = 'font:italic 60px/1.2 "Playfair Display",serif;text-align:center;color:#f5d596;';
const figuras = [
  ['O Remador', 'Sete estrelas. Cruza o céu de abril com o braço estendido.'],
  ['A Ponte', 'Cinco estrelas. Liga o horizonte norte ao centro do mapa.'],
  ['O Anzol', 'Quatro estrelas. Aparece no leste antes do amanhecer.'],
  ['A Vela', 'Quatro estrelas. Marca o começo da estação seca.'],
] as const;
const fichas = `set.seed(12)
ouro <- "#f5d596"
for(d in c(7,9)) rect(d,d,210-d,297-d,border=ouro)
astro <- function(x,y,tamanho){
  a <- 1:8*pi/4
  r <- rep(c(.19,1),4)*tamanho
  polygon(x+r*cos(a),y+r*sin(a),col=ouro,border=NA)
}
xs <- list(c(101,71,59,84,101,118,145,160),c(64,86,102,122,136),c(148,166,153,129),c(93,73,90,113))
ys <- list(c(137,120,144,156,137,108,99,125),c(191,179,201,185,195),c(157,143,131,150),c(90,81,74,81))
for(i in 1:4){
  x0 <- 19+89*((i-1)%%2)
  y0 <- 51+113*((i-1)%/%2)
  rect(x0,y0,x0+83,y0+105,border="#f5d596",col="#0b1d3c")
  points(runif(150,x0+2,x0+81),runif(150,y0+2,y0+62),pch=16,col="#e9f4ff99",cex=runif(150,.05,.4))
  x <- xs[[i]]
  y <- ys[[i]]
  k <- min(60/diff(range(x)),42/diff(range(y)))
  x <- x0+41.5+(x-mean(range(x)))*k
  y <- y0+34+(y-mean(range(y)))*k
  lines(x,y,col=ouro,lwd=2)
  for(j in seq_along(x)) astro(x[j],y[j],if(j==1) 7 else 3.4)
}`;
const brilho = `set.seed(5)
par(bg="#08162e",mar=c(3.6,3.6,.6,.8),mgp=c(2.3,.6,0),col.axis="#f5d596",col.lab="#f5d596",fg="#5b6780",las=1,cex.axis=1.05,cex.lab=1.15)
d <- c(42,95,160,230)
m <- c(.8,1.4,1.9,2.3)
dx <- runif(16,60,300)
my <- 2.4+dx/130+runif(16,-.35,.55)
plot(0,type="n",xlim=c(0,320),ylim=c(5.6,.3),xlab="Distância (anos-luz)",ylab="Magnitude",bty="n")
abline(h=1:5,v=seq(0,300,50),col="#1e2c48")
points(dx,my,pch=16,cex=1.1,col="#9fb4d6")
for(i in 1:4){
  a <- 1:8*pi/4
  r <- rep(c(.19,1),4)
  polygon(d[i]+9*r*cos(a),m[i]+.3*r*sin(a),col="#f5d596",border=NA)
}
text(d+12,m-.08,c("Alvena","Mirta","Tauriel","Oruna"),adj=c(0,.5),font=3,cex=1.4,col="#f5d596")`;

export const constelacoes = modelo(
  'constelacoes',
  'Constelações',
  'Mapa, fichas e tabela de estrelas',
  'Artísticos',
  () =>
    edicao('Atlas da noite', [
      ...prancha(noite, atlas),
      linha('CÉU IMAGINÁRIO    /    PRANCHA IV', 15, ouro, 18, 15, 180, { alinhamento: 'center' }),
      letreiro(
        'Atlas da noite',
        15,
        26,
        180,
        'font:italic 68px/1.2 "Playfair Display",serif;text-align:center;color:#f5d596;',
      ),
      linha('Estrela principal', 20, ouro, 258.5, 47, 65, { fonte: 'Playfair Display', italico: true }),
      linha('Constelação', 20, ouro, 258.5, 135, 55, { fonte: 'Playfair Display', italico: true }),
    ], [
      ...prancha(noite, fichas),
      linha('CÉU IMAGINÁRIO    /    PRANCHA V', 15, ouro, 18, 15, 180, { alinhamento: 'center' }),
      letreiro('Quatro figuras', 15, 25, 180, cursiva),
      ...figuras.flatMap(([nome, texto], i) => [
        linha(nome, 27, ouro, 119 + 113 * (i >> 1), 21 + 89 * (i % 2), 79, { fonte: 'Playfair Display', italico: true, alinhamento: 'center' }),
        linha(texto, 17, '#e9f4ff', 131 + 113 * (i >> 1), 23 + 89 * (i % 2), 75, { alinhamento: 'center' }),
      ]),
    ], [
      ...prancha(noite, `for(d in c(7,9)) rect(d,d,210-d,297-d,border="#f5d596")`),
      linha('CÉU IMAGINÁRIO    /    PRANCHA VI', 15, ouro, 18, 15, 180, { alinhamento: 'center' }),
      letreiro('Brilho e distância', 15, 25, 180, cursiva),
      grafico(brilho, 18, 56, 174, 118),
      em(
        tabelaDe(
          [
            ['Estrela principal', 'Figura', 'Anos-luz', 'Magnitude'],
            ['Alvena', 'O Remador', '42', '0,8'],
            ['Mirta', 'A Ponte', '95', '1,4'],
            ['Tauriel', 'O Anzol', '160', '1,9'],
            ['Oruna', 'A Vela', '230', '2,3'],
          ],
          '#f5e6c4',
          17,
        ),
        20, 186, 170,
      ),
      linha('Quanto menor a magnitude, mais brilhante a estrela. Todas as estrelas são inventadas.', 17, '#e9f4ff', 258, 20, 170),
    ]),
  'Lato',
);
