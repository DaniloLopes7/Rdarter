import { R, caixa, fio, letrado, novo, topo } from './base';

const papel = '#f3eee4', tinta = '#1c1a17', vermelho = '#cd2c1b', cartao = '#e6dfd0', cinza = '#686157';
const s = letrado('Newsreader Display'), t = letrado('Inter');
const T = { peso: 300, entrelinha: 0.98, espacamento: -0.045 };
const alto = (n: string, cor = tinta) => topo(t, ['Observatório do Rio', 'Séries no tempo', '1994 a 2025', n], cor, cor);

export const series = novo({
  chave: 'series',
  nome: 'Séries no tempo',
  descricao: 'Linhas empilhadas em relevo',
  grupo: 'Artísticos',
  para: 'contar como uma medida mudou ao longo de muitos anos',
  cores: { papel, tinta, destaque: vermelho, cartao },
  paginas: ['Capa com 32 anos em relevo', 'O ano em volta do relógio', 'Tendência, estação e resto', 'O que vem com margem de erro'],
  folhas: () => [
    [
      caixa(vermelho, 0, 0, 210, 297), ...alto('1', papel),
      R(`mensal <- c(4.1,4.6,4.4,3.2,2.1,1.4,1.0,.8,1.1,1.9,2.8,3.6)
primeiro <- 1994
ultimo <- 2025
aumento <- .55
# desenho
par(bg="${vermelho}",mar=rep(0,4),xaxs="i",yaxs="i"); set.seed(11)
anos <- primeiro:ultimo; n <- length(anos); plot.new(); plot.window(c(0,1),c(n+1,-5.4)); x <- seq(0,1,length.out=420)
for(i in 1:n){ pico <- mensal*(1+aumento*i/n)*runif(12,.55,1.35); y <- rep(0,length(x)); for(k in 1:12) y <- y+pico[k]*exp(-((x-(k-.5)/12)/runif(1,.022,.040))^2)
  y <- y*1.35*sin(pi*x)^.55+abs(filter(rnorm(length(x)+8),rep(1/5,5),circular=TRUE)[seq_along(x)])*.12; polygon(c(0,x,1),c(i,i-y,i),col="${vermelho}",border=NA); lines(x,i-y,lwd=1.7,col="${papel}") }`, 14, 22, 182, 176),
      s('Trinta e dois\nanos de chuva', 9, 206, 198, 118, papel, T), t('Cada linha é um ano, de janeiro a dezembro. Dados fictícios.', 10, 276, 120, 14.5, papel),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), s('O ano dá\numa volta', 9, 20, 200, 128, tinta, T),
      R(`mes <- c("jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez")
antes <- c(210,232,221,158,98,70,52,41,60,97,140,182)
agora <- c(262,301,274,170,88,54,36,30,52,110,186,238)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i"); m <- max(antes,agora); R <- m*1.24
plot.new(); plot.window(c(-R,R),c(-R,R)); f <- function(v){ z <- spline(1:13,c(v,v[1]),xout=seq(1,13,length.out=400),method="periodic")$y; a <- pi/2-(seq(1,13,length.out=400)-1)*2*pi/12; list(x=z*cos(a),y=z*sin(a)) }
g <- pretty(c(0,m),3); g <- g[g>0&g<=m*1.08]; for(k in g) symbols(0,0,circles=k,inches=FALSE,add=TRUE,fg="#d3cab8")
a <- pi/2-(0:11)*pi/6; segments(0,0,m*1.05*cos(a),m*1.05*sin(a),col="#d3cab8"); q <- f(agora); polygon(q$x,q$y,col=adjustcolor("${vermelho}",.9),border=NA); p <- f(antes); lines(p$x,p$y,lwd=3,col="${tinta}")
text(m*1.15*cos(a),m*1.15*sin(a),mes,cex=1.45,col="${tinta}"); text(4,g+m*.03,g,adj=0,cex=1.05,col="${papel}")`, 14, 92, 182, 170),
      fio(tinta, 10, 266, 190), t('Vermelho: média de 2016 a 2025, em milímetros. Linha preta: média de 1994 a 2003.', 10, 271, 88, 14.5, cinza), t('O verão ficou mais molhado e o inverno, mais seco.', 112, 271, 88, 17, tinta, { peso: 500, entrelinha: 1.35 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel), s('Três coisas\nao mesmo tempo', 9, 20, 200, 104, papel, T),
      R(`ano <- c(2020,2021,2022,2023,2024,2025)
total <- c(1380,1452,1431,1540,1608,1663)
estacao <- c(1.72,1.94,1.80,1.18,.74,.52,.40,.33,.50,.84,1.24,1.60)
resto <- c(.1,-.2,.3,-.1,0,.1,-.1,.2,-.3,.4,-.1,.2,-.2,.1,.5,-.3,.1,-.1,.2,-.2,.1,.3,-.4,.1,.2,.1,-.6,.3,-.1,.1,.1,-.2,.2,-.1,.4,-.3,.1,.8,-.2,.1,-.1,.2,.1,-.1,-.3,.2,.1,-.2,.3,-.1,.9,-.4,.1,.1,-.2,.1,.2,-.2,.4,.1,-.2,.5,-.1,1.4,-.3,.1,.2,-.1,.1,-.2,.6,-.1)
# desenho
par(bg="${tinta}",mfrow=c(3,1),mar=c(.6,0,3.6,0),oma=c(2.2,0,0,0),xaxs="i",yaxs="i"); n <- length(ano)*12; x <- 1:n
tend <- approx(seq(6.5,n,12),total/12,x,rule=2)$y; L <- list(tend,rep(estacao,length(ano)),resto); nome <- c("Tendência: sobe devagar","Estação: volta todo ano","Resto: o que ninguém previu")
for(i in 1:3){ v <- L[[i]]; r <- range(v); if(i==2) r[1] <- 0; d <- diff(r); plot.new(); plot.window(c(0,n+1),r+c(if(i==2) 0 else -.12,.12)*d)
  abline(v=seq(0,n,12)+.5,col="#3a362f")
  if(i==1) lines(x,v,lwd=5,col="${vermelho}") else if(i==2) polygon(c(1,x,n),c(0,v,0),col="${papel}",border=NA) else { segments(x,0,x,v,lwd=3.4,lend=1,col=ifelse(v==max(v),"${vermelho}","#a89f8f")); abline(h=0,col="#a89f8f") }
  mtext(nome[i],3,line=1,adj=0,cex=1.05,font=2,col="${papel}") }
mtext(ano,1,line=1,at=seq(6.5,n,12),cex=.95,col="#a89f8f")`, 10, 84, 190, 176),
      t('A barra vermelha é a enchente de abril de 2025: choveu mais que o dobro do esperado para o mês.', 10, 270, 120, 15.5, papel),
    ],
    [
      caixa(cartao, 0, 0, 210, 297), ...alto('4'), s('E depois?', 9, 23, 200, 150, tinta, T),
      R(`ano <- c(2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025)
chuva <- c(1240,1302,1218,1287,1334,1296,1371,1402,1380,1452,1431,1540,1608,1663)
frente <- 6
# desenho
par(bg="${cartao}",mar=c(2.4,0,0,0),xaxs="i",yaxs="i"); n <- length(ano); fim <- ano[n]+frente; m <- lm(chuva~ano); s <- summary(m)$sigma
b <- coef(m)[2]; x2 <- ano[n]:fim; y2 <- chuva[n]+b*(x2-ano[n]); plot.new(); plot.window(c(ano[1]-1,fim+1),c(min(chuva)*.86,max(y2)+4.6*s))
for(k in c(3,2,1)){ e <- k*s*sqrt((x2-ano[n])/frente); polygon(c(x2,rev(x2)),c(y2+e,rev(y2-e)),col=adjustcolor("${vermelho}",.2),border=NA) }
lines(x2,y2,lwd=3,lty=3,col="${vermelho}"); lines(ano,chuva,lwd=4,col="${tinta}"); points(ano[n],chuva[n],pch=21,cex=2.2,lwd=3,bg="${cartao}",col="${tinta}")
f <- function(v) format(round(v),big.mark=".",decimal.mark=","); text(ano[n]-.4,chuva[n]+s*.7,f(chuva[n]),adj=1,cex=1.9,font=2,col="${tinta}"); text(fim,y2[frente+1]+s*3.7,f(round(y2[frente+1],-1)),adj=1,cex=1.9,font=2,col="${vermelho}")
q <- seq(ano[1],fim,3); mtext(q,1,line=.9,at=q,cex=1.1,col="${cinza}")`, 10, 78, 190, 134),
      fio(tinta, 10, 222, 190), s('Até 2031, espere uns 1.840 milímetros por ano. Pode ser menos, pode ser mais: a faixa mostra o tamanho da dúvida.', 9.5, 228, 188, 36, tinta, { peso: 300, entrelinha: 1.18, espacamento: -0.02 }), t('Milímetros por ano. A faixa mais clara cobre quase todos os casos.', 10, 276, 150, 14, cinza),
    ],
  ],
});
