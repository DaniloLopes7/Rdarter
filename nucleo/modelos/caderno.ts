import { edicao, em, forma, grafico, linha, modelo, tabelaDe } from './comum';

const papel = '#f6efdd',
  terra = '#783a22',
  mata = '#2c4533';
const topo = (n: string, titulo: string) => [
  forma(papel),
  linha('HERBÁRIO    /    ' + n, 14, terra, 16, 18, 78, { fonte: 'JetBrains Mono' }),
  linha('12 de março', 14, terra, 16, 98, 94, { alinhamento: 'right', fonte: 'JetBrains Mono' }),
  forma(terra, 18, 27, 174, 0.4),
  linha(titulo, 46, mata, 34, 18, 174, { fonte: 'Times New Roman', italico: true }),
];
const folhas = `par(bg="#f6efdd",mar=rep(0,4))
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,17.4),ylim=c(0,16),xaxs="i",yaxs="i")
cp <- c(4.2,5.1,5.8,6.4,7,7.7)
lg <- c(1.6,1.9,2.3,2.4,2.8,3)
cor <- c("#a9b089","#97a47a","#829066","#667b54","#506649","#3a5340")
t <- seq(0,1,length.out=120)
for(i in 1:6){
  cx <- c(2.9,8.7,14.5)[(i-1)%%3+1]
  base <- if(i<4) 9 else .9
  k <- .78
  alt <- cp[i]*k
  larg <- lg[i]*k/2*sin(pi*t^.8)^.9
  segments(cx,base-.6,cx,base,col="#63492e",lwd=4)
  polygon(cx+c(larg,-rev(larg)),base+alt*c(t,rev(t)),col=cor[i],border="#344c38",lwd=2)
  segments(cx,base,cx,base+alt,col="#e6dbab",lwd=2)
  for(j in seq(12,96,9)) for(l in c(-1,1))
    segments(cx,base+alt*t[j],cx+l*larg[min(j+12,120)]*.9,base+alt*t[min(j+12,120)],col="#e6dbab")
  text(cx+1.6,base+.3,i,font=3,cex=1.9,col="#783a22")
  text(cx+1.6,base-.35,if(i<4) "sombra" else "sol",cex=1.1,col="#2c4533")
}`;
const medidas = `par(bg="#f6efdd",mar=c(3.5,3.6,.6,.6),mgp=c(2.3,.6,0),las=1,bty="l",fg="#783a22",col.axis="#2c4533",col.lab="#2c4533",cex.axis=1.1,cex.lab=1.15)
cp <- c(4.2,5.1,5.8,6.4,7,7.7)
lg <- c(1.6,1.9,2.3,2.4,2.8,3)
plot(cp,lg,type="n",xlim=c(3.8,8.2),ylim=c(1.3,3.3),xlab="Comprimento (cm)",ylab="Largura (cm)",xaxt="n",yaxt="n")
axis(1,4:8)
axis(2,c(1.5,2,2.5,3),c("1,5","2,0","2,5","3,0"))
abline(lm(lg~cp),col="#a34123",lty=2,lwd=2)
points(cp,lg,pch=21,cex=2.4,bg=rep(c("#a9b089","#506649"),each=3),col="#344c38")
text(cp+.12,lg-.1,1:6,font=3,cex=1.25,col="#783a22")
legend("topleft",c("Sombra","Sol"),pch=21,pt.bg=c("#a9b089","#506649"),pt.cex=2,bty="n",cex=1.15,text.col="#2c4533")`;
const paisagem = `set.seed(31)
par(bg="#f6efdd",mar=rep(0,4),xaxs="i",yaxs="i")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,174),ylim=c(0,118))
rect(0,0,174,118,col="#ede2c4",border=NA)
t <- seq(0,2*pi,length.out=200)
polygon(122+11*cos(t),92+11*sin(t),col="#c8643f",border=NA)
x <- seq(0,174,length.out=500)
cor <- c("#c3c9ad","#9fae8c","#75906f","#4b6a50","#2c4533")
for(i in 1:5){
  y <- 86-14*i+(15-2*i)*sin(x/(30-2*i)+i*1.9)+4*sin(x/9+i)
  polygon(c(x,174,0),c(y,0,0),col=cor[i],border=NA)
  if(i>2) for(j in sample(20:480,16*(i-2))) {
    a <- runif(1,3,5)*(i-1)/2
    polygon(x[j]+c(-1,1,0)*a*.35,y[j]+c(-1,-1,a),col=cor[i],border=NA)
  }
}
u <- seq(0,1,length.out=80)
rio <- 88+22*sin(u*5)*(1-u*.6)
polygon(c(rio-9*(1-u)-.6,rev(rio+9*(1-u)+.6)),c(34*u,rev(34*u)),col="#d9e0cf",border=NA)
rect(0,0,174,118,border="#783a22",lwd=2)`;

export const caderno = modelo('caderno', 'Caderno de campo', 'Pranchas, medidas e paisagem', 'Artísticos', () =>
  edicao('Trilha da nascente', [
    forma(papel),
    linha('HERBÁRIO    /    04', 14, terra, 16, 18, 78, { fonte: 'JetBrains Mono' }),
    linha('12 de março    ·    7h20', 14, terra, 16, 98, 94, {
      alinhamento: 'right',
      fonte: 'JetBrains Mono',
    }),
    forma(terra, 18, 27, 174, 0.4),
    linha('Trilha da nascente', 46, mata, 34, 18, 174, { fonte: 'Times New Roman', italico: true }),
    grafico(
      `set.seed(12)
par(bg="#f6efdd",mar=rep(0,4))
plot(0,type="n",xlim=c(-6,6),ylim=c(-1,12),ann=FALSE,axes=FALSE,asp=1)
t <- seq(0,1,length.out=90)
for (lado in c(-1,1)) {
  caule <- function(u) lado*(.8+2*u+.25*sin(6*u))
  lines(caule(t),10*t,col="#63492e",lwd=2)
  for (i in 1:12) {
    u <- .06+i*.068
    comprimento <- (2.3-u)*runif(1,.85,1.15)
    x <- caule(u)+(-1)^i*comprimento*t
    y <- 10*u+comprimento*(t^2+.2*sin(pi*t))
    largura <- .29*comprimento*sin(pi*t)^.8
    polygon(c(x,rev(x)),c(y+largura,rev(y-largura)),
            col=if(i%%2) "#506649" else "#829066",border="#344c38")
    lines(x,y,col="#e6dbab")
    j <- seq(14,70,8)
    segments(x[j],y[j],x[j+7],y[j+7]+largura[j+7],col="#c8c697")
  }
  points(caule(1)+c(-.22,.22,0),c(10,10.2,10.6),pch=16,cex=2,col="#a34123")
}`,
      18,
      58,
      174,
      146,
    ),
    linha('Fig. 04    /    Dois ramos na margem úmida', 16, terra, 205, 18, 174, { italico: true }),
    forma(terra, 18, 221, 174, 0.4),
    linha('Observação fictícia', 18, terra, 231, 18, 81, { negrito: true }),
    linha('Folhas alternadas, com nervuras claras. Frutos em grupos de três.', 18, mata, 244, 18, 81, {
      fonte: 'Times New Roman',
    }),
    linha('Na próxima visita', 18, terra, 231, 111, 81, { negrito: true }),
    linha('Medir as folhas mais baixas e comparar com os ramos que recebem sol.', 18, mata, 244, 111, 81, {
      fonte: 'Times New Roman',
    }),
  ], [
    ...topo('05', 'Seis folhas, da sombra ao sol'),
    grafico(folhas, 18, 56, 174, 160),
    linha('Fig. 05    /    Folhas em tamanho ampliado, na mesma escala', 16, terra, 219, 18, 174, { italico: true }),
    forma(terra, 18, 231, 174, 0.4),
    linha('As três primeiras nasceram na sombra. As outras recebem sol pela manhã e são maiores e mais escuras.', 20, mata, 239, 18, 174, {
      fonte: 'Times New Roman', entrelinha: 1.4,
    }),
  ], [
    ...topo('06', 'Medidas em centímetros'),
    em(
      tabelaDe(
        [
          ['Folha', 'Luz', 'Comprimento', 'Largura'],
          ['1', 'Sombra', '4,2', '1,6'],
          ['2', 'Sombra', '5,1', '1,9'],
          ['3', 'Sombra', '5,8', '2,3'],
          ['4', 'Sol', '6,4', '2,4'],
          ['5', 'Sol', '7,0', '2,8'],
          ['6', 'Sol', '7,7', '3,0'],
          ['Média', '', '6,0', '2,3'],
        ],
        mata, 17,
      ),
      18, 56, 174,
    ),
    grafico(medidas, 18, 161, 174, 84),
    linha('Fig. 06    /    Folhas mais longas também são mais largas', 16, terra, 248, 18, 174, { italico: true }),
    linha('São só seis folhas, medidas em um dia. O padrão pede uma segunda visita.', 18, mata, 260, 18, 174, { fonte: 'Times New Roman' }),
  ], [
    ...topo('07', 'O caminho de volta'),
    grafico(paisagem, 18, 56, 174, 118),
    linha('Fig. 07    /    O vale visto da pedra, às 9h10', 16, terra, 177, 18, 174, { italico: true }),
    ...(
      [
        ['7h20', 'Neblina baixa. A trilha está úmida até a primeira ponte.'],
        ['8h05', 'Colhi as seis folhas em dois ramos vizinhos.'],
        ['9h10', 'O sol passa a crista e alcança a margem direita.'],
      ] as const
    ).flatMap(([h, t], i) => [
      forma(terra, 18, 191 + i * 23, 174, 0.4),
      linha(h, 17, terra, 197 + i * 23, 18, 30, { fonte: 'JetBrains Mono' }),
      linha(t, 21, mata, 196 + i * 23, 52, 140, { fonte: 'Times New Roman' }),
    ]),
    linha('Registro fictício', 16, terra, 268, 18, 174, { italico: true }),
  ]),
);
