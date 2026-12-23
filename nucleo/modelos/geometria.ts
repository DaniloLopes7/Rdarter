import { edicao, grafico, linha, manchete, modelo, prancha } from './comum';

const tinta = '#17161a';
const estudo = `t <- seq(0,2*pi,length.out=360)
preto <- "#17161a"
azul <- "#1238aa"
for(i in seq(15,195,30)) segments(i,67,i,247,col="#d2ccbb")
for(i in seq(67,247,30)) segments(15,i,195,i,col="#d2ccbb")
polygon(75+60*cos(t),127+60*sin(t),border=NA,col="#e7301b")
polygon(c(15,135,135),c(247,127,247),col=azul,border=NA)
polygon(c(75,135,135),c(187,127,187),col=preto,border=NA)
rect(15,67,75,97,col="#ffd323",border=NA)
rect(135,67,195,127,col=preto,border=NA)
polygon(165+30*cos(t),97+30*sin(t),col="#f6f1df",border=NA)
polygon(165+30*cos(t),217+30*sin(t),col="#ffd323",border=NA)
x <- seq(135,187,13)
rect(x,127,x+8,187,col=preto,border=NA)
segments(15,187,135,67,lwd=12,col=preto)`;

const moldura = `rect(0,0,210,5,col="#17161a",border=NA)
rect(165,16,195,46,col="#ffd323",border=NA)
t <- seq(0,2*pi,length.out=200)
polygon(180+15*cos(t),31+15*sin(t),col="#1238aa",border=NA)
segments(c(15,111),208,c(99,195),208,col="#17161a",lwd=5)`;
const proporcao = `par(bg="#f6f1df",mar=rep(0,4),xaxs="i",yaxs="i")
v <- c(28.4,25.4,16.6,15.3,14.3)
n <- c("Vermelho","Fundo","Azul","Preto","Amarelo")
cor <- c("#e7301b","#f6f1df","#1238aa","#17161a","#ffd323")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,100),ylim=c(0,44))
fim <- cumsum(v)
rect(fim-v,9,fim,9+v,col=cor,border="#17161a",lwd=3)
text(fim-v/2,9+v+2.6,paste0(format(v,decimal.mark=","),"%"),font=2,cex=1.45,col="#17161a")
text(fim-v/2,4.5,n,cex=1.15,col="#17161a")`;
const cartazete = `rect(0,186,210,297,col="#1238aa",border=NA)
t <- seq(0,2*pi,length.out=300)
polygon(c(0,105,0),c(100,186,186),col="#17161a",border=NA)
polygon(130+42*cos(t[1:150]),186-42*sin(t[1:150]),col="#ffd323",border=NA)
polygon(130+20*cos(t[1:150]),186-20*sin(t[1:150]),col="#f6f1df",border=NA)
for(x in seq(180,204,8)) rect(x,110,x+4,186,col="#17161a",border=NA)`;

export const geometria = modelo('geometria', 'Geometria', 'Forma, proporção e manifesto', 'Artísticos', () =>
  edicao('Forma', [
    ...prancha('#f6f1df', estudo),
    manchete('Forma', 132, tinta, 13, 15, 120),
    linha('Nº 03', 30, tinta, 20, 148, 47, { alinhamento: 'right', negrito: true }),
    linha('Cor e ritmo', 19, tinta, 35, 148, 47, { alinhamento: 'right' }),
    linha('Estudos de composição', 29, tinta, 261, 15, 126, { negrito: true }),
    linha('6 × 6', 29, tinta, 261, 145, 50, { alinhamento: 'right' }),
  ], [
    ...prancha('#f6f1df', moldura),
    manchete('Medida', 104, tinta, 14, 15, 137),
    linha('Quanto cada cor ocupa na composição da página anterior', 24, tinta, 52, 15, 130),
    grafico(proporcao, 15, 78, 180, 122),
    linha('O vermelho domina', 25, tinta, 213, 15, 84, { negrito: true }),
    linha('Ele cobre 28% da área e ainda parece maior, porque é uma forma única.', 19, tinta, 226, 15, 82),
    linha('O fundo trabalha', 25, tinta, 213, 111, 84, { negrito: true }),
    linha('Um quarto da folha fica sem tinta. É esse vazio que separa as formas.', 19, tinta, 226, 111, 82),
    linha('Área visível dentro da grade, sem contar a linha diagonal.', 16, tinta, 268, 15, 180),
  ], [
    ...prancha('#e7301b', cartazete),
    manchete('Menos cor.', 116, '#ffffff', 16, 15, 187),
    manchete('Mais corte.', 116, tinta, 52, 15, 187),
    ...[
      'Comece pela grade. Ela decide antes de você.',
      'Use três formas. A quarta pede uma razão.',
      'Deixe um canto quieto.',
      'Se a cor grita, diminua a forma.',
    ].flatMap((t, i) => [
      linha(String(i + 1), 40, '#ffd323', 196 + i * 20, 15, 18, { negrito: true }),
      linha(t, 25, '#ffffff', 199 + i * 20, 36, 156, { negrito: true }),
    ]),
  ]),
  'DM Sans',
);
