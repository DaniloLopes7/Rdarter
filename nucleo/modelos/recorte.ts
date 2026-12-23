import { edicao, grafico, letreiro, linha, modelo, prancha } from './comum';

const tinta = '#100e0e';
const colagem = `set.seed(19)
preto <- "#100e0e"
vermelho <- "#ef182a"
polygon(c(0,210,210,0),c(0,0,186,245),col=vermelho,border=NA)
x <- seq(0,210,2)
y <- 201-.24*x+runif(length(x),-5,5)
polygon(c(x,210,0),c(y,260,265),col=preto,border=NA)
grade <- expand.grid(x=seq(0,210,3),y=seq(0,222,3))
with(grade,points(x,y,pch=16,cex=.1+1.6*(1-x/210)^2,col=preto))
estrela <- function(x,y,r,n,cor){
  a <- (1:(2*n)) * pi/n-.32
  raio <- r*rep(c(.46,1),n)
  polygon(x+raio*cos(a),y+raio*sin(a),col=cor,border=NA)
}
estrela(121,131,105,12,"white")
estrela(121,131,88,12,preto)
estrela(159,202,45,5,vermelho)
estrela(159,202,24,5,"white")
estrela(36,50,24,5,preto)
polygon(c(0,x,210),c(297,253-.12*x+runif(length(x),-3,3),297),col="white",border=NA)`;

const faixa = (fundo: string, cor: string, tamanho: number, graus: number) =>
  `font:700 ${tamanho}px/1.25 "Oswald",sans-serif;letter-spacing:-.015em;background:${fundo};color:${cor};text-align:center;transform:rotate(${graus}deg);`;
const programa = `set.seed(8)
polygon(c(0,210,210,0),c(0,0,48,66),col="#ef182a",border=NA)
g <- expand.grid(x=seq(0,210,3),y=seq(0,64,3))
g <- g[g$y<62-.085*g$x,]
points(g$x,g$y,pch=16,cex=.1+1.4*(g$x/210)^2,col="#100e0e")
for(y in c(111,157,203)) {
  x <- seq(12,196,3)
  lines(x,y+runif(length(x),-.8,.8),col="#100e0e",lwd=2)
}
estrela <- function(x,y,r,n,cor){
  a <- (1:(2*n))*pi/n-.32
  k <- r*rep(c(.46,1),n)
  polygon(x+k*cos(a),y+k*sin(a),col=cor,border=NA)
}
x <- seq(0,210,2)
polygon(c(0,x,210),c(297,260-.04*x+runif(length(x),-2.5,2.5),297),col="#100e0e",border=NA)
estrela(180,266,24,5,"#ef182a")
estrela(180,266,12,5,"white")`;
const materiais = `set.seed(27)
x <- seq(0,210,2)
polygon(c(0,x,210),c(0,130-.05*x+runif(length(x),-3,3),0),col="#bc0017",border=NA)
polygon(c(0,0,120),c(0,52,0),col="#100e0e",border=NA)
a <- 1:24*pi/12
k <- 26*rep(c(.6,1),12)
polygon(196+k*cos(a),22+k*sin(a),col="white",border=NA)`;
const meioTom = `par(bg="white",mar=rep(0,4))
v <- c(18,15,12,9)
n <- c("Revista","Jornal","Tecido","Foto")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-5,20),ylim=c(.4,4.6))
for(i in 1:4){
  y <- 5-i
  cor <- if(i==1) "#ef182a" else "#100e0e"
  g <- expand.grid(x=seq(.15,v[i]-.1,.3),y=seq(y-.3,y+.3,.12))
  points(g$x,g$y,pch=16,cex=.35+.95*g$x/v[i],col=cor)
  text(-5,y,n[i],adj=0,font=2,cex=1.5,col="#100e0e")
  text(v[i]+.4,y,v[i],adj=0,font=2,cex=1.9,col=cor)
}`;

export const recorte = modelo('recorte', 'Recorte pop', 'Cartaz, programa e materiais', 'Artísticos', () =>
  edicao('Corta e cola', [
    ...prancha('#ffffff', colagem),
    letreiro(
      'OFICINA DE COLAGEM',
      85,
      7,
      117,
      'font:700 19px/2 "Oswald",sans-serif;color:white;background:black;text-align:center;transform:rotate(4deg);',
      5,
    ),
    letreiro(
      'CORTA',
      6,
      45,
      196,
      'font:700 180px/1 "Oswald",sans-serif;letter-spacing:-.01em;background:white;color:black;text-align:center;transform:rotate(-9deg);',
      16,
    ),
    letreiro(
      'E',
      23,
      113,
      40,
      'font:700 76px/1.3 "Oswald",sans-serif;text-align:center;background:black;color:white;transform:rotate(14deg);',
      5,
    ),
    letreiro(
      'COLA',
      49,
      116,
      156,
      'font:700 164px/1 "Oswald",sans-serif;letter-spacing:.005em;text-align:center;background:#bc0017;color:white;transform:rotate(7deg);',
      11,
    ),
    letreiro(
      '24 AGO    /    15h',
      7,
      201,
      120,
      'font:700 34px/1.5 "Oswald",sans-serif;color:black;background:white;text-align:center;transform:rotate(-6deg);',
      7,
    ),
    linha('Traga revistas e uma tesoura.', 29, tinta, 258, 15, 180, { negrito: true }),
    linha('Praça do Papel    /    Entrada livre    /    Evento fictício', 17, tinta, 276, 15),
  ], [
    ...prancha('#ffffff', programa),
    letreiro('PROGRAMA', 6, 14, 196, faixa('#100e0e', '#ffffff', 124, -4), 9),
    ...(
      [
        ['15h', 'Mesa aberta', 'Escolha um lugar e espalhe as revistas.'],
        ['15h30', 'Corta', 'Separe formas, letras e fundos.'],
        ['16h30', 'Cola', 'Monte sua página, da base para o topo.'],
        ['17h30', 'Mural', 'Pendure o trabalho e veja os outros.'],
      ] as const
    ).flatMap(([h, t, d], i) => [
      letreiro(h, 12, 74 + i * 46, 62, faixa(i % 2 ? '#100e0e' : '#bc0017', '#ffffff', 52, i % 2 ? 3 : -4), 5),
      linha(t, 40, tinta, 74 + i * 46, 84, 112, { negrito: true }),
      linha(d, 20, tinta, 91 + i * 46, 84, 104),
    ]),
    linha('A oficina termina às 18h.', 24, '#ffffff', 271, 15, 180, { negrito: true }),
  ], [
    ...prancha('#ffffff', materiais),
    letreiro('O QUE TRAZER', 8, 14, 170, faixa('#ffffff', '#100e0e', 72, -3), 7),
    linha('Revistas velhas\nTesoura sem ponta\nCola em bastão\nUma foto sua', 29, '#ffffff', 61, 18, 90, {
      negrito: true,
      entrelinha: 1.55,
    }),
    linha('Nós levamos papel, tecido e tinta. Venha com uma roupa que possa sujar.', 21, '#ffffff', 68, 122, 70),
    linha('Do que foram feitas as 54 colagens da última edição', 29, tinta, 140, 15, 180, { negrito: true }),
    grafico(meioTom, 15, 164, 180, 98),
    linha('Conta o material principal de cada trabalho. Dados fictícios.', 17, tinta, 270, 15, 180),
  ]),
  'Work Sans',
);
