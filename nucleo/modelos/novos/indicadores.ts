import { R, TITULO, caixa, letrado, novo, topo } from './base';

const papel = '#0b0f0d', tinta = '#eef3ee', verde = '#5dffa0', cartao = '#171e1a', fraco = '#8d9a92';
const t = letrado('Inter'), m = letrado('JetBrains Mono');
const alto = (n: string) => topo(m, ['PAINEL', 'SEMANA 24', '8 A 14 DE JUNHO', n], tinta, fraco);
const mini = (dados: string, x: number, y: number, w: number, h: number) => R(`serie <- c(${dados})
# desenho
par(bg="${cartao}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(serie); r <- range(serie); plot.new(); plot.window(c(.6,n+.6),r+c(-.12,.2)*diff(r))
lines(1:n,serie,lwd=3,col="${verde}"); points(n,serie[n],pch=21,cex=1.7,lwd=2.5,bg="${cartao}",col="${verde}")`, x, y, w, h);

export const indicadores = novo({
  chave: 'indicadores',
  nome: 'Painel de indicadores',
  descricao: 'Escuro, com medidores e minigráficos',
  grupo: 'Profissionais',
  para: 'acompanhar muitos números de uma vez, toda semana',
  cores: { papel, tinta, destaque: verde, cartao },
  paginas: ['Painel da semana em cartões', 'Seis medidores contra a meta', 'Todos os números com a curva de 12 semanas'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('1'), t('Semana 24', 8.5, 21, 196, 136, tinta, TITULO),
      caixa(cartao, 8, 72, 194, 96, 24), m('PEDIDOS POR DIA, 30 DIAS', 16, 79, 90, 12.5, fraco), t('1.284', 15, 86, 80, 62, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('+9% sobre a semana 23', 130, 93, 64, 15, verde, { alinhamento: 'right', peso: 500 }),
      R(`pedidos <- c(142,150,161,158,149,120,98,151,160,172,166,158,131,104,162,171,180,176,169,140,112,170,182,172,168,164,186,195,190,209)
# desenho
par(bg="${cartao}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(pedidos); plot.new(); plot.window(c(.4,n+.6),c(0,max(pedidos)*1.08))
rect(1:n-.36,0,1:n+.36,pedidos,col=c(rep("#2b3a32",n-7),rep("${verde}",7)),border=NA)`, 16, 113, 178, 48),
      ...([['ENTREGA', '2,1 dias', '3.1,3.0,3.1,2.9,2.8,2.8,2.6,2.7,2.5,2.4,2.2,2.1', 8], ['DEVOLUÇÃO', '1,8%', '3.0,2.8,2.9,2.6,2.7,2.4,2.5,2.2,2.1,2.2,1.9,1.8', 73.7], ['NOTA', '4,8', '4.3,4.4,4.3,4.5,4.4,4.5,4.6,4.6,4.7,4.6,4.7,4.8', 139.4]] as const).flatMap(([a, b, d, x]) => [caixa(cartao, x, 171, 62.6, 58, 24), m(a, x + 7, 178, 50, 12.5, fraco), t(b, x + 6.5, 184, 54, 36, tinta, { peso: 500, espacamento: -0.045, entrelinha: 1.15 }), mini(d, x + 7, 201, 48.6, 21)]),
      caixa(verde, 8, 232, 95.4, 57, 24), t('Três recordes', 14.5, 238, 84, 36, papel, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t('Domingo passou de 200 pedidos pela primeira vez, sem atraso.', 15, 264, 74, 15.5, papel),
      caixa(cartao, 106.6, 232, 95.4, 57, 24), t('Um alerta', 113, 238, 84, 36, tinta, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t('Estoque de caixas dura mais nove dias. Compra pedida. Dados fictícios.', 113.5, 264, 76, 15.5, fraco),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Seis medidores', 8.5, 21, 196, 104, tinta, TITULO),
      R(`nome <- c("Pedidos no prazo","Capacidade usada","Estoque em dia","Chamados resolvidos","Meta de receita","Equipe presente")
valor <- c(94,78,61,88,103,97)
meta <- c(92,85,75,85,100,95)
# desenho
par(bg="${papel}",mfrow=c(3,2),mar=rep(.4,4),xaxs="i",yaxs="i")
arco <- function(de,ate,cor){ a <- seq(de,ate,length.out=200); polygon(c(cos(a),.8*rev(cos(a))),c(sin(a),.8*rev(sin(a))),col=cor,border=NA) }
g <- function(v) pi*1.15-pmin(v,110)/110*pi*1.3
for(i in seq_along(nome)){
  ok <- valor[i]>=meta[i]; plot.new(); plot.window(c(-1.5,1.5),c(-1.06,1.16))
  arco(g(0),g(110),"#1f2924"); arco(g(0),g(valor[i]),if(ok) "${verde}" else "#ff9d5c")
  a <- g(meta[i]); segments(.76*cos(a),.76*sin(a),1.06*cos(a),1.06*sin(a),lwd=3,col="${tinta}")
  text(0,.08,paste0(valor[i],"%"),cex=4.2,col="${tinta}"); text(0,-.32,paste0("meta ",meta[i],"%"),cex=1.25,col="${fraco}")
  text(0,-.82,nome[i],cex=1.5,font=2,col="${tinta}")
}`, 10, 62, 190, 205), m('O risco branco é a meta. Laranja: abaixo dela.', 10, 276, 150, 12.5, fraco),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'), t('Linha por linha', 8.5, 21, 196, 104, tinta, TITULO),
      R(`nome <- c("Pedidos","Receita, mil R$","Compra média, R$","Entrega, dias","Devolução, %","Chamados","Visitas, mil","Quem volta, %")
pedidos <- c(830,870,910,905,960,990,1010,1060,1090,1130,1178,1284)
receita <- c(118,121,130,126,139,142,148,151,158,166,171,189)
compra <- c(142,139,143,139,145,143,147,142,145,147,145,147)
entrega <- c(3.1,3.0,3.1,2.9,2.8,2.8,2.6,2.7,2.5,2.4,2.2,2.1)
devolucao <- c(3.0,2.8,2.9,2.6,2.7,2.4,2.5,2.2,2.1,2.2,1.9,1.8)
chamados <- c(96,92,99,88,85,90,79,74,76,70,66,61)
visitas <- c(31,33,32,35,37,36,39,41,40,43,46,49)
voltam <- c(22,22,23,24,24,25,27,26,28,29,30,31)
subir <- c(TRUE,TRUE,TRUE,FALSE,FALSE,FALSE,TRUE,TRUE)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
D <- list(pedidos,receita,compra,entrega,devolucao,chamados,visitas,voltam); k <- length(D); plot.new(); plot.window(c(0,190),c(k,0))
f <- function(v) format(v,big.mark=".",decimal.mark=",",trim=TRUE)
for(i in 1:k){ v <- D[[i]]; n <- length(v); y <- (max(v)-v)/diff(range(v)); x <- 78+(1:n-1)*56/(n-1)
  segments(0,i-1+.01,190,i-1+.01,col="#26302b"); text(0,i-.5,nome[i],adj=c(0,.5),cex=1.4,col="${tinta}")
  polygon(c(x,rev(x)),c(i-1+.22+y*.52,rep(i-.16,n)),col="#13291d",border=NA); lines(x,i-1+.22+y*.52,lwd=2.6,col="${verde}"); points(x[n],i-1+.22+y[n]*.52,pch=19,cex=1.1,col="${verde}")
  d <- round((v[n]/v[n-1]-1)*100); bom <- (d>=0)==subir[i]; text(166,i-.5,f(v[n]),adj=c(1,.5),cex=2.1,col="${tinta}"); text(190,i-.5,paste0(if(d>0) "+" else if(d<0) "−" else "",abs(d),"%"),adj=c(1,.5),cex=1.3,font=2,col=if(bom) "${verde}" else "#ff9d5c") }
segments(0,k-.01,190,k-.01,col="#26302b")`, 10, 64, 190, 196), m('Curva: 12 semanas. À direita: valor de hoje e mudança em uma semana.', 10, 268, 190, 12.5, fraco),
    ],
  ],
});
