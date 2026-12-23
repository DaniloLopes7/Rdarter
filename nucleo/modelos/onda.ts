import { edicao, forma, grafico, letreiro, linha, modelo, prancha } from './comum';

const papel = '#f8edcf',
  indigo = '#123451';
const ondas = `set.seed(18)
t <- seq(0,2*pi,length.out=320)
polygon(124+33*cos(t),111+33*sin(t),col="#bc4027",border=NA)
x <- seq(-5,220,length.out=850)
for(i in 1:7){
  centro <- c(165,40,123,197,60,150,5)[i]
  base <- 166+21*i
  cor <- c("#688997","#275371","#103558")[1+i%%3]
  onda <- function(u) {
    pico <- exp(-((x-centro)/31)^2)
    list(x=x+(39+8*cos(i))*pico*(1-u),
         y=base+58*u-(74-44*u)*pico+7*sin(x/16+u*3+i))
  }
  a <- onda(0)
  polygon(c(a$x,220,-5),c(a$y,320,320),col=cor,border=NA)
  for(u in (0:24/24)^1.45) lines(onda(u),col="#f8edcf",lwd=if(u==0) 5 else .9)
  j <- sample(which(abs(x-centro)<22),85)
  points(a$x[j],a$y[j]-rexp(85,.26),pch=16,cex=runif(85,.1,.9),col="#f8edcf")
}`;

const serifa = { fonte: 'EB Garamond', italico: true } as const;
const selo = 'font:700 21px/2 "Hanken Grotesk",sans-serif;background:#9e321f;text-align:center;color:white;';
const mares = `par(bg="#f8edcf",mar=rep(0,4),xaxs="i",yaxs="i")
h <- seq(-9,177,length.out=1800)
m <- .9+.5*cos(2*pi*h/12.42)+.2*cos(2*pi*h/12)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-9,177),ylim=c(-1.05,2.05))
for(a in c(0,.5,1,1.5)){
  segments(-9,a,177,a,col="#c9b98f",lty=3)
}
cor <- c("#688997","#275371","#103558")
for(i in 0:2){
  y <- m*(1-.12*i)-.38*i+.05*sin(h/9+2*i)*(i>0)
  polygon(c(h,177,-9),c(y,-2,-2),col=cor[i+1],border=NA)
  lines(h,y,col="#f8edcf",lwd=4)
  for(j in 1:9) lines(h,y-(j/9)^1.4*(.42+.1*i)*(1+.35*(m-.9)),col="#f8edcf",lwd=.9)
}
dias <- c("Seg","Ter","Qua","Qui","Sex","Sáb","Dom")
for(d in 1:7){
  s <- h>=24*(d-1) & h<24*d
  k <- which(s)[which.max(m[s])]
  points(h[k],m[k],pch=16,cex=1.5,col="#bc4027")
  text(max(h[k],3),m[k]+.13,format(round(m[k],1),nsmall=1,decimal.mark=","),font=2,cex=1.25,col="#9e321f")
  text(24*d-12,1.92,dias[d],cex=1.15,col="#123451")
}`;
const vazante = `t <- seq(0,2*pi,length.out=320)
polygon(60+15*cos(t),188+15*sin(t),col="#bc4027",border=NA)
x <- seq(0,210,length.out=700)
for(i in 1:4){
  b <- 196+i*19
  y <- b+5*sin(x/24+i*1.7)+2.5*sin(x/11+i)
  polygon(c(x,210,0),c(y,300,300),col=c("#8ea6ac","#688997","#275371","#103558")[i],border=NA)
  lines(x,y,col="#f8edcf",lwd=4)
  for(j in 1:8) lines(x,y+j*2.1+j*.25*sin(x/18+j/2),col="#f8edcf",lwd=.8)
}`;

export const onda = modelo('onda', 'Onda', 'Gravura, marés e notas', 'Artísticos', () =>
  edicao('Onda', [
    ...prancha(papel, ondas),
    letreiro(
      'ONDA',
      14,
      15,
      29,
      'font:74px/1 "EB Garamond",serif;writing-mode:vertical-rl;text-orientation:upright;color:#123451;',
    ),
    letreiro('07', 46, 18, 15, 'font:700 21px/2 "Hanken Grotesk",sans-serif;background:#9e321f;text-align:center;color:white;'),
    linha('Mar de inverno', 29, indigo, 16, 91, 102, {
      fonte: 'EB Garamond',
      alinhamento: 'right',
      italico: true,
    }),
    linha('Série costeira    /    Gravura em R', 15, indigo, 30, 91, 102, { alinhamento: 'right' }),
  ], [
    forma(papel),
    letreiro('II', 14, 15, 15, selo),
    linha('Sete dias de maré', 48, indigo, 14, 36, 158, serifa),
    linha(
      'A semana começa com a maré mais alta. Dia após dia, a diferença entre cheia e vazante diminui pouco a pouco. No domingo, o maior nível já está 40 centímetros mais baixo.',
      21, indigo, 44, 36, 150, { fonte: 'EB Garamond', entrelinha: 1.45 },
    ),
    grafico(mares, 0, 82, 210, 150),
    linha('Altura da maré em metros. O número marca a maior cheia de cada dia.', 17, indigo, 244, 18, 174),
    linha('Curva simulada com dois ciclos, um de 12,42 horas e outro de 12 horas.', 17, '#9e321f', 254, 18, 174),
  ], [
    ...prancha(papel, vazante),
    letreiro(
      'VAZANTE', 14, 15, 24,
      'font:58px/1 "EB Garamond",serif;writing-mode:vertical-rl;text-orientation:upright;color:#123451;',
    ),
    letreiro('III', 46, 18, 15, selo),
    ...(
      [
        ['Segunda, 12h20', 'A água sobe a escada do cais e apaga três degraus.'],
        ['Quinta, 17h10', 'Vento leste. Os barcos voltam cedo, um atrás do outro.'],
        ['Domingo, 11h', 'O mar quase não se mexe. Fica na areia o desenho da onda.'],
      ] as const
    ).flatMap(([q, t], i) => [
      linha(q, 17, '#9e321f', 44 + i * 40, 84, 108, { negrito: true }),
      linha(t, 27, indigo, 52 + i * 40, 84, 106, serifa),
    ]),
  ]),
  'Hanken Grotesk',
);
