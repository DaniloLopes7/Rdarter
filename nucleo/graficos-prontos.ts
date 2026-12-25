/** Gráficos que recebem só nomes e valores. O desenho é em milímetros: a letra tem o mesmo tamanho em um cartão pequeno e em uma folha inteira. */
export const DESENHOS = {
  colunas: 'valores no tempo ou por grupo, até 16',
  duplas: 'dois valores por nome, como este ano e o passado (series e valores com 2 listas)',
  barras: 'ordem entre itens, com nomes compridos',
  linha: 'um valor que muda no tempo',
  linhas: 'de 2 a 5 séries no tempo (series e uma lista de valores para cada)',
  rosca: 'partes de um todo, de 2 a 6',
  divisao: 'uma barra só, dividida em partes, de 2 a 6',
  blocos: 'partes de um todo com muitos itens, de 4 a 14',
  malha: '100 quadrados que mostram uma porcentagem',
  calor: 'uma tabela de números em cores (series são as linhas, nomes são as colunas)',
  dispersao: 'cada nome em dois eixos: valores com 2 listas, e eixos com os 2 nomes',
  cronograma: 'nomes com começo e fim: valores com [começo, fim] de cada nome',
} as const;
export type Desenho = keyof typeof DESENHOS;
export interface PedidoDeGrafico {
  desenho: Desenho; nomes: string[];
  /** Uma lista, ou uma lista para cada série. */
  valores: number[] | number[][];
  series?: string[]; eixos?: string[];
  /** O nome que aparece na cor viva. Sem ele, o maior valor, ou o último no tempo. */
  destaque?: string;
  /** Texto colado ao número: `R$ ` antes, `%` ou ` mil` depois. */
  antes?: string; depois?: string;
}
export interface CoresDoGrafico { fundo: string; tinta: string; fraco: string; destaque: string; apoio: string; sobreDestaque: string }

const aspas = (t: string) => '"' + t.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
const nomesR = (l: readonly string[]) => `c(${l.map(aspas).join(',')})`, numerosR = (l: readonly number[]) => `c(${l.join(',')})`;
/** Quantas séries cada desenho lê, e quantos nomes ficam bons nele. */
const PEDE: Record<Desenho, { series: readonly [number, number]; nomes: readonly [number, number] }> = {
  colunas: { series: [1, 1], nomes: [2, 31] }, duplas: { series: [2, 2], nomes: [2, 12] }, barras: { series: [1, 1], nomes: [2, 14] }, linha: { series: [1, 1], nomes: [3, 60] },
  linhas: { series: [2, 5], nomes: [3, 60] }, rosca: { series: [1, 1], nomes: [2, 6] }, divisao: { series: [1, 1], nomes: [2, 6] }, blocos: { series: [1, 1], nomes: [3, 14] },
  malha: { series: [1, 1], nomes: [2, 5] }, calor: { series: [2, 12], nomes: [2, 31] }, dispersao: { series: [2, 2], nomes: [3, 20] }, cronograma: { series: [2, 2], nomes: [2, 14] },
};
/** Confere o pedido e devolve as séries. O erro diz o que mandar no lugar. */
export function conferirGrafico(g: PedidoDeGrafico): number[][] {
  if (!Object.hasOwn(DESENHOS, g.desenho)) throw Error(`Não há o gráfico ${String(g.desenho)}. Use: ${Object.keys(DESENHOS).join(', ')}.`);
  if (!Array.isArray(g.nomes) || !Array.isArray(g.valores)) throw Error(`O gráfico ${g.desenho} precisa de nomes e valores, em listas.`);
  const cruas = (Array.isArray(g.valores[0]) ? g.valores : [g.valores]) as number[][];
  // [início, fim] de cada nome é o jeito natural de escrever um cronograma. Com dois nomes, só nele os pares não deixam dúvida.
  const pares = PEDE[g.desenho].series[1] === 2 && PEDE[g.desenho].series[0] === 2 && cruas.length === g.nomes.length && cruas.every((v) => Array.isArray(v) && v.length === 2) && (cruas.length !== 2 || g.desenho === 'cronograma');
  const series = pares ? [cruas.map((v) => v[0]!), cruas.map((v) => v[1]!)] : cruas, { series: [a, b], nomes: [c, d] } = PEDE[g.desenho];
  if (series.length < a || series.length > b) throw Error(`O gráfico ${g.desenho} lê ${a === b ? a : `de ${a} a ${b}`} ${b === 1 ? 'lista' : 'listas'} de valores, e vieram ${series.length}.`);
  if (g.nomes.length < c || g.nomes.length > d) throw Error(`O gráfico ${g.desenho} fica bom com ${c} a ${d} nomes, e vieram ${g.nomes.length}. ${g.nomes.length > d ? 'Junte os menores em “Outros” ou use outro desenho.' : ''}`.trim());
  for (const [i, s] of series.entries()) {
    if (s.length !== g.nomes.length) throw Error(`O gráfico ${g.desenho} tem ${g.nomes.length} nomes, e a lista ${i + 1} tem ${s.length} valores. Mande um valor para cada nome.`);
    if (!s.every((v) => typeof v === 'number' && Number.isFinite(v))) throw Error(`O gráfico ${g.desenho} só lê números, com ponto nos decimais e sem unidade: 1250.5, e não "R$ 1.250,50". A unidade vai em antes ou depois.`);
  }
  if (g.series && g.series.length !== series.length) throw Error(`O gráfico ${g.desenho} tem ${series.length} listas de valores e ${g.series.length} nomes em series.`);
  if (['rosca', 'divisao', 'blocos', 'malha'].includes(g.desenho) && (series[0]!.some((v) => v < 0) || !series[0]!.some((v) => v > 0))) throw Error(`O gráfico ${g.desenho} mostra partes de um todo, e não aceita valor negativo.`);
  return series;
}

// As contas que todo desenho usa. L e A são a largura e a altura da área, em milímetros.
const base = (c: CoresDoGrafico, antes: string, depois: string) => `par(bg="${c.fundo}",mar=rep(0,4),xaxs="i",yaxs="i"); plot.new()
L <- par("pin")[1]*25.4; A <- par("pin")[2]*25.4; plot.window(c(0,L),c(0,A)); n <- length(nome)
viva <- "${c.destaque}"; tinta <- "${c.tinta}"; fraco <- "${c.fraco}"; apoio <- "${c.apoio}"; fundo <- "${c.fundo}"
numero <- function(v) paste0(${aspas(antes)},sub("-","\\u2212",format(v,big.mark=".",decimal.mark=",",trim=TRUE,scientific=FALSE)),${aspas(depois)})
largo <- function(s,pt,f=1) strwidth(s,cex=pt/par("ps"),font=f)
escreve <- function(x,y,s,pt,cor,adj=0,f=1,cabe=Inf) { w <- largo(s,pt,f); k <- min(1,cabe/pmax(.1,w)); if(adj==.5) x <- pmin(pmax(x,w*k/2+.3),L-w*k/2-.3); text(x,y,s,cex=pt*k/par("ps"),col=cor,adj=c(adj,.5),font=f) }
bloco <- function(x0,y0,x1,y1,cor,r=raio) { r <- max(0,min(r,abs(x1-x0)/2,abs(y1-y0)/2)); a <- seq(0,pi/2,length.out=14)
  polygon(c(x1-r+r*cos(a),x0+r-r*sin(a),x0+r-r*cos(a),x1-r+r*sin(a)),c(y1-r+r*sin(a),y1-r+r*cos(a),y0+r-r*sin(a),y0+r-r*cos(a)),col=cor,border=NA) }
sobre <- function(cor) { z <- col2rgb(cor)/255; z <- ifelse(z<=.04045,z/12.92,((z+.055)/1.055)^2.4); if(sum(z*c(.2126,.7152,.0722))>.18) "#111111" else "#ffffff" }`;
/** Uma escala de tons, do destaque ao apoio, para partes de um todo. O escolhido fica na cor viva. */
const TONS = `tons <- colorRampPalette(c(tinta,apoio))(max(2,n-1)); cor <- character(n); cor[alvo] <- viva; cor[-alvo] <- tons[seq_len(n-1)]`;

const DESENHAR: Record<Desenho, string> = {
  colunas: `vao <- if(n>14) .9 else if(n>8) 1.6 else 3; w <- (L-vao*(n-1))/n; pt <- max(8.5,min(17,w*.95))
alto <- max(valor,0); baixo <- min(valor,0); pe <- 7+if(baixo<0) 6 else 0; k <- (A-pe-pt*.36-3)/(alto-baixo); zero <- pe-baixo*k; x <- (1:n-1)*(w+vao)
for(i in 1:n) bloco(x[i],min(zero,zero+valor[i]*k),x[i]+w,max(zero,zero+valor[i]*k),if(i==alvo) viva else apoio)
v <- numero(valor); mostra <- largo(max(v),8.5)<w+vao | 1:n==alvo
escreve(x[mostra]+w/2,zero+valor[mostra]*k+ifelse(valor[mostra]<0,-1,1)*(pt*.18+1.4),v[mostra],pt,ifelse((1:n)[mostra]==alvo,tinta,fraco),.5,2,pmax(w+vao-.6,ifelse((1:n)[mostra]==alvo,18,0)))
pula <- ceiling(max(largo(nome,9))/(w+vao)*.86); q <- seq(1,n,by=max(1,pula)); escreve(x[q]+w/2,2.4,nome[q],9,ifelse(q==alvo,tinta,fraco),.5,1,(w+vao)*max(1,pula)-.8)`,
  duplas: `vao <- if(n>8) 2.4 else 5; w <- (L-vao*(n-1))/n; m <- max(a,b); k <- (A-7-16)/m; x <- (1:n-1)*(w+vao); pt <- max(8,min(13,w*.52))
for(i in 1:n) { bloco(x[i],7,x[i]+w/2-.4,7+b[i]*k,apoio); bloco(x[i]+w/2+.4,7,x[i]+w,7+a[i]*k,viva) }
if(max(largo(numero(b),8.5))<w/2+.6) escreve(x+w/4,7+b*k+pt*.18+1.2,numero(b),pt*.9,fraco,.5,1,w/2); escreve(x+w*.75,7+a*k+pt*.18+1.2,numero(a),pt,tinta,.5,2,max(w/2,w*.62+vao*.5))
escreve(x+w/2,2.4,nome,9.5,fraco,.5,1,w+vao-1)
bloco(0,A-4,3.4,A-.6,viva,1); escreve(5,A-2.3,serie[1],10,tinta,0,2); p <- 5+largo(serie[1],10,2)+6; bloco(p,A-4,p+3.4,A-.6,apoio,1); escreve(p+5,A-2.3,serie[2],10,fraco)`,
  barras: `o <- order(-valor); nome <- nome[o]; valor <- valor[o]; alvo <- match(alvo,o); passo <- A/n; m <- max(valor,0); v <- numero(valor)
if(passo>=12.5) { g <- min(9,passo*.4); y <- A-(1:n-1)*passo; pt <- min(14,8+passo*.22)
  for(i in 1:n) { bloco(0,y[i]-6.6-g,L,y[i]-6.6,adjustcolor(apoio,.38),min(raio,g/2)); bloco(0,y[i]-6.6-g,max(g,L*max(valor[i],0)/m),y[i]-6.6,if(i==alvo) viva else apoio,min(raio,g/2)) }
  escreve(0,y-3,nome,pt,tinta,0,1,L*.7); escreve(L,y-3,v,pt,ifelse(1:n==alvo,tinta,fraco),1,2)
} else { g <- passo*.66; pt <- max(8,min(11,passo*1.25)); c0 <- min(L*.52,max(largo(nome,pt))+3); c1 <- L-max(largo(v,pt,2))-2.5; y <- A-(1:n-.5)*passo
  for(i in 1:n) bloco(c0,y[i]-g/2,c0+max(.8,(c1-c0)*max(valor[i],0)/m),y[i]+g/2,if(i==alvo) viva else apoio,min(raio,g/2))
  escreve(0,y,nome,pt,ifelse(1:n==alvo,tinta,fraco),0,1,c0-2); escreve(c0+(c1-c0)*pmax(valor,0)/m+2,y,v,pt,tinta,0,2) }`,
  linha: `fim <- numero(valor[n]); pt <- min(30,max(15,L*.16)); dir <- largo(fim,pt,2)+5; if(dir>L*.36) { pt <- pt*(L*.36-5)/(dir-5); dir <- L*.36 }
lo <- min(valor); hi <- max(valor); if(lo>=0 && lo<hi*.45) lo <- 0 else lo <- lo-(hi-lo)*.25; if(hi==lo) hi <- lo+1; x <- seq(2,L-dir,length.out=n); y <- 9+(valor-lo)/(hi-lo)*(A-9-9)
for(g in 1:3) segments(0,9+(A-18)*g/3,L-dir+2,9+(A-18)*g/3,col=adjustcolor(fraco,.22),lwd=.8); segments(0,9,L-dir+2,9,col=adjustcolor(fraco,.5),lwd=1)
for(j in 1:24) polygon(c(x,rev(x)),c(y,rep(9,n)+(y[n:1]-9)*(1-j/24)),col=adjustcolor(viva,.018),border=NA); lines(x,y,col=viva,lwd=3.4,lend=0,ljoin=0)
points(x[n],y[n],pch=21,cex=2.1,bg=viva,col=fundo,lwd=2.5); escreve(x[n]+4,y[n],fim,pt,tinta,0,2)
q <- setdiff(c(which.max(valor),which.min(valor)),n); if(length(q)) { points(x[q],y[q],pch=19,cex=.9,col=viva); escreve(pmin(pmax(x[q],largo(numero(valor[q]),10,2)/2),L-dir),y[q]+ifelse(valor[q]==max(valor),4.4,-4.2),numero(valor[q]),10,fraco,.5,2) }
pula <- max(1,ceiling(max(largo(nome,9)+3)/((L-dir)/n))); q <- rev(seq(n,1,by=-pula)); escreve(pmin(pmax(x[q],largo(nome[q],9)/2),L-dir+dir*.5),3.4,nome[q],9,fraco,.5)`,
  linhas: `s <- nrow(m); pt <- 11; dir <- min(L*.36,max(largo(serie,pt,2),largo(numero(m[,n]),pt,2))+6); lo <- min(m); hi <- max(m); if(lo>=0 && lo<hi*.45) lo <- 0 else lo <- lo-(hi-lo)*.12; if(hi==lo) hi <- lo+1
x <- seq(1,L-dir,length.out=n); y <- 9+(m-lo)/(hi-lo)*(A-15); for(g in 0:3) segments(0,9+(A-15)*g/3,L-dir+2,9+(A-15)*g/3,col=adjustcolor(fraco,if(g) .22 else .5),lwd=.8)
cor <- rep(apoio,s); cor[alvo] <- viva; for(i in c(setdiff(1:s,alvo),alvo)) { lines(x,y[i,],col=cor[i],lwd=if(i==alvo) 4 else 2.4,lend=0,ljoin=0); points(x[n],y[i,n],pch=21,cex=if(i==alvo) 1.9 else 1.3,bg=cor[i],col=fundo,lwd=2) }
o <- order(y[,n]); r <- y[o,n]; for(z in 1:60) for(i in seq_len(s-1)) if(r[i+1]-r[i]<10) { d <- (10-r[i+1]+r[i])/2; r[i] <- r[i]-d; r[i+1] <- r[i+1]+d }; r <- r+max(0,9-min(r)); r <- r-max(0,max(r)-A+5)
escreve(L-dir+4,r+2.1,serie[o],pt,ifelse(o==alvo,tinta,fraco),0,2,dir-4); escreve(L-dir+4,r-2.3,numero(m[o,n]),pt,ifelse(o==alvo,tinta,fraco),0,1,dir-4)
pula <- max(1,ceiling(max(largo(nome,9)+3)/((L-dir)/n))); q <- rev(seq(n,1,by=-pula)); escreve(pmin(pmax(x[q],largo(nome[q],9)/2),L-dir),3.4,nome[q],9,fraco,.5)`,
  rosca: `${TONS}
lado <- L>A*1.25; R <- if(lado) min(A/2,L*.27) else min(L/2,(A-n*6.4-5)/2); cx <- if(lado) R else L/2; cy <- if(lado) A/2 else A-R; p <- valor/sum(valor); f <- pi/2-2*pi*c(0,cumsum(p)); folga <- .55/R
for(i in 1:n) { t <- seq(f[i]-folga,min(f[i]-folga,f[i+1]+folga),length.out=90); polygon(cx+c(R*cos(t),R*.66*cos(rev(t))),cy+c(R*sin(t),R*.66*sin(rev(t))),col=cor[i],border=NA) }
escreve(cx,cy+R*.07,paste0(round(p[alvo]*100),"%"),R*1.12,tinta,.5,2,R*1.1); escreve(cx,cy-R*.24,nome[alvo],max(8,min(11,R*.3)),fraco,.5,1,R*1.08)
x0 <- if(lado) 2*R+L*.07 else 0; passo <- if(lado) min(13,A/n) else 6.4; y <- if(lado) A/2+passo*(n-1)/2-(1:n-1)*passo else (n:1)*6.4-3.2; pt <- if(lado) min(13,passo*1.15) else 10
for(i in 1:n) { bloco(x0,y[i]-1.6,x0+3.2,y[i]+1.6,cor[i],min(raio,1)); if(i<n) segments(x0,y[i]-passo/2,L,y[i]-passo/2,col=adjustcolor(fraco,.3),lwd=.8) }
v <- numero(valor); escreve(x0+5.6,y,nome,pt,tinta,0,1,L-x0-8-max(largo(v,pt,2))); escreve(L,y,v,pt,tinta,1,2)`,
  divisao: `${TONS}
p <- valor/sum(valor); vao <- 1.2; w <- p*(L-vao*(n-1)); x <- c(0,cumsum(w+vao))[1:n]; g <- max(12,A-23); for(i in 1:n) { bloco(x[i],A-g,x[i]+w[i],A,cor[i]); s <- paste0(round(p[i]*100),"%"); pt <- min(26,g*.8); if(largo(s,pt,2)<w[i]-6) escreve(x[i]+3.4,A-g+pt*.2+2.6,s,pt,sobre(cor[i]),0,2) }
celula <- L/n; y <- A-g-6.5; for(i in 1:n) bloco((i-1)*celula,y-1.5,(i-1)*celula+3,y+1.5,cor[i],min(raio,1)); escreve((1:n-1)*celula+4.8,y,nome,10,fraco,0,1,celula-6.5); escreve((1:n-1)*celula,y-7.4,numero(valor),16,tinta,0,2,celula-2)`,
  blocos: `o <- order(-valor); nome <- nome[o]; valor <- valor[o]; alvo <- match(alvo,o); ${TONS}
quadro <- function(i,x0,y0,x1,y1) { if(!length(i)) return(invisible()); w <- x1-x0; h <- y1-y0; a <- valor[i]/sum(valor[i])*w*h; curto <- min(w,h)
  pior <- function(z) { s <- sum(z); max(curto^2*max(z)/s^2,s^2/(curto^2*min(z))) }; q <- 1; while(q<length(a) && pior(a[1:(q+1)])<=pior(a[1:q])) q <- q+1; s <- sum(a[1:q])/curto; u <- c(0,cumsum(a[1:q]/s))
  for(j in 1:q) { r <- if(w>=h) c(x0,y1-u[j+1],x0+s,y1-u[j]) else c(x0+u[j],y1-s,x0+u[j+1],y1); caixa(i[j],r[1]+.6,r[2]+.6,r[3]-.6,r[4]-.6) }
  if(q<length(i)) if(w>=h) quadro(i[-(1:q)],x0+s,y0,x1,y1) else quadro(i[-(1:q)],x0,y0,x1,y1-s) }
caixa <- function(i,x0,y0,x1,y1) { w <- x1-x0; h <- y1-y0; bloco(x0,y0,x1,y1,cor[i]); z <- sobre(cor[i]); if(h>=7 && w>=10) escreve(x0+2.8,y1-4.4,nome[i],if(h>16) 10.5 else 9,z,0,2,w-5)
  if(h>=15) { pt <- min(38,h*.62,w*.62); escreve(x0+2.8,y0+pt*.18+2.4,numero(valor[i]),pt,z,0,1,w-5.6) } }
quadro(1:n,-.6,-.6,L+.6,A+.6)`,
  malha: `${TONS}
p <- valor/sum(valor)*100; q <- floor(p); s <- 100-sum(q); if(s>0) { i <- order(q-p)[1:s]; q[i] <- q[i]+1 }; quem <- rep(1:n,q); lado <- L>A*1.2; col <- if(L>A*3.6) 20 else 10; lin <- 100/col
T <- if(lado) min(A,L*.62/col*lin) else min(A-n*6.6-4,L/col*lin); d <- T/lin; x0 <- 0; for(k in 1:100) { i <- (k-1)%%lin; j <- (k-1)%/%lin; bloco(x0+j*d+.5,A-(i+1)*d+.5,x0+(j+1)*d-.5,A-i*d-.5,cor[quem[k]],min(raio,d*.28)) }
x <- if(lado) d*col+L*.06 else 0; passo <- if(lado) min(13,A/n) else 6.6; y <- if(lado) A-passo/2-(1:n-1)*passo else (n:1)*6.6-3.4; pt <- if(lado) min(13,passo*1.1) else 10.5
for(i in 1:n) { bloco(x,y[i]-1.6,x+3.2,y[i]+1.6,cor[i],min(raio,1)); if(i<n) segments(x,y[i]-passo/2,L,y[i]-passo/2,col=adjustcolor(fraco,.3),lwd=.8) }; v <- paste0(round(p),"%"); escreve(x+5.6,y,nome,pt,tinta,0,1,L-x-8-max(largo(v,pt,2))); escreve(L,y,v,pt,tinta,1,2)`,
  calor: `s <- nrow(m); c0 <- min(L*.28,max(largo(serie,10))+3); w <- (L-c0)/n; h <- (A-6.5)/s; z <- (m-min(m))/max(1e-9,diff(range(m))); rampa <- colorRampPalette(c(adjustcolor(apoio,1),viva))(101)
for(i in 1:s) for(j in 1:n) { cor <- rampa[1+round(z[i,j]*100)]; bloco(c0+(j-1)*w+.4,A-i*h+.4,c0+j*w-.4,A-(i-1)*h-.4,cor,min(raio,min(w,h)*.22)); v <- numero(m[i,j]); pt <- min(12,h*1.2,w*1.1); if(pt>=6.5 && largo(v,pt)<w-1) escreve(c0+(j-.5)*w,A-(i-.5)*h,v,pt,sobre(cor),.5,1) }
escreve(0,A-(1:s-.5)*h,serie,min(10.5,max(7.5,h*1.4)),tinta,0,1,c0-2); pula <- max(1,ceiling(max(largo(nome,8.5)+1)/w)); q <- seq(1,n,by=pula); escreve(c0+(q-.5)*w,2.6,nome[q],8.5,fraco,.5,1,w*pula)`,
  dispersao: `folga <- function(v) { d <- diff(range(v)); if(!d) d <- 1; range(v)+c(-.12,.14)*d }; fx <- folga(a); fy <- folga(b); x <- 2+(a-fx[1])/diff(fx)*(L-4); y <- 8+(b-fy[1])/diff(fy)*(A-15)
segments(0,8,L,8,col=fraco,lwd=1); segments(0,8,0,A-6,col=fraco,lwd=1); mx <- 2+(mean(a)-fx[1])/diff(fx)*(L-4); my <- 8+(mean(b)-fy[1])/diff(fy)*(A-15); segments(mx,8,mx,A-6,col=adjustcolor(fraco,.4),lty=3); segments(0,my,L,my,col=adjustcolor(fraco,.4),lty=3)
escreve(L,3.4,paste(eixo[1],"\\u2192"),9.5,fraco,1); escreve(0,A-2.4,paste("\\u2191",eixo[2]),9.5,fraco)
symbols(x,y,circles=ifelse(1:n==alvo,3.6,2.5),inches=FALSE,add=TRUE,bg=ifelse(1:n==alvo,viva,apoio),fg=ifelse(1:n==alvo,viva,apoio)); w <- largo(nome,10,2); usados <- cbind(x-3,y-3,x+3,y+3)
for(i in order(1:n!=alvo)) { p <- rbind(c(x[i]+if(i==alvo) 5.2 else 4,y[i]),c(x[i]-4.4-w[i],y[i]),c(x[i]-w[i]/2,y[i]+5.6),c(x[i]-w[i]/2,y[i]-5.6)); k <- 1; for(j in 1:4) { z <- c(p[j,1],p[j,2]-2,p[j,1]+w[i],p[j,2]+2); if(z[1]>=.5 && z[3]<=L && z[4]<=A-5 && z[2]>=8.5 && !any(z[1]<usados[-i,3] & z[3]>usados[-i,1] & z[2]<usados[-i,4] & z[4]>usados[-i,2])) { k <- j; break } }
  usados <- rbind(usados,c(p[k,1],p[k,2]-2,p[k,1]+w[i],p[k,2]+2)); escreve(p[k,1],p[k,2],nome[i],10,if(i==alvo) tinta else fraco,0,if(i==alvo) 2 else 1) }`,
  cronograma: `lo <- min(a); hi <- max(b); s <- seq(lo,hi); c0 <- min(L*.34,max(largo(nome,10.5))+4); w <- (L-c0)/(hi-lo+1); passo <- (A-7)/n; g <- min(9,passo*.62); y <- A-7-(1:n-.5)*passo; x <- function(v) c0+(v-lo)*w
for(j in seq_along(s)) segments(x(s[j]),0,x(s[j]),A-6,col=adjustcolor(fraco,.25),lwd=.8); pula <- max(1,ceiling((largo("00",9)+2)/w)); q <- seq(1,length(s),by=pula); escreve(x(s[q])+w/2,A-2.8,s[q],9,fraco,.5)
for(i in 1:n) { cor <- if(i==alvo) viva else if(i%%2) tinta else apoio; bloco(x(a[i])+.4,y[i]-g/2,x(b[i])+w-.4,y[i]+g/2,cor,min(raio*1.5,g/2)); v <- numero(b[i]-a[i]+1); if(largo(v,9.5,2)+4<(b[i]-a[i]+1)*w) escreve(x(a[i])+3,y[i],v,9.5,sobre(cor),0,2) }; escreve(0,y,nome,10.5,tinta,0,1,c0-3)`,
};

/** O código R de um gráfico: os dados primeiro, um por linha, e o desenho depois. `cantos`: raio das barras, em milímetros. */
export function codigoDoGrafico(g: PedidoDeGrafico, cores: CoresDoGrafico, cantos = 0): string {
  const series = conferirGrafico(g), um = series[0]!, noTempo = g.desenho === 'linha', porSerie = g.desenho === 'linhas', de = porSerie ? (g.series ?? []) : g.nomes;
  const maior = um.indexOf(Math.max(...um)), escolhido = g.destaque === undefined ? -1 : de.indexOf(g.destaque), alvo = (escolhido >= 0 ? escolhido : porSerie ? 0 : g.desenho === 'cronograma' ? um.length - 1 : noTempo ? um.length - 1 : maior) + 1;
  const dados = [`nome <- ${nomesR(g.nomes)}`], nomesDasSeries = g.series ?? series.map((_, i) => `Série ${i + 1}`);
  if (g.desenho === 'linhas' || g.desenho === 'calor') dados.push(...series.map((s, i) => `s${i + 1} <- ${numerosR(s)}`), `serie <- ${nomesR(nomesDasSeries)}`);
  else if (series.length === 2) dados.push(`a <- ${numerosR(series[0]!)}`, `b <- ${numerosR(series[1]!)}`, ...(g.desenho === 'duplas' ? [`serie <- ${nomesR(nomesDasSeries)}`] : g.desenho === 'dispersao' ? [`eixo <- ${nomesR(g.eixos?.length === 2 ? g.eixos : nomesDasSeries)}`] : []));
  else dados.push(`valor <- ${numerosR(um)}`);
  const matriz = g.desenho === 'linhas' || g.desenho === 'calor' ? `m <- rbind(${series.map((_, i) => `s${i + 1}`).join(',')})\n` : '';
  return `${dados.join('\n')}\nalvo <- ${alvo}\n# desenho\nraio <- ${cantos}\n${base(cores, g.antes ?? '', g.depois ?? '')}\n${matriz}${DESENHAR[g.desenho]}`;
}
