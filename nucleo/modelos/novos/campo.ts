import { R, caixa, fio, foto, letrado, novo, topo } from './base';

const papel = '#f1e7d8', tinta = '#2c1c12', terra = '#a74d27', cartao = '#e2d2bb', cinza = '#796453';
const s = letrado('Newsreader Display'), t = letrado('Work Sans');
const S = { peso: 300, entrelinha: 0.98, espacamento: -0.045 };
const alto = (n: string, cor = tinta) => topo(t, ['Núcleo de Costa', 'Estudo de campo', 'Março de 2026', n], cor, cor);

export const campo = novo({
  chave: 'campo',
  nome: 'Estudo de campo',
  descricao: 'Terra e papel, com mapa de pontos',
  grupo: 'Artísticos',
  para: 'relatar uma saída de campo com fotos, mapa e medidas',
  cores: { papel, tinta, destaque: terra, cartao },
  paginas: ['Capa com foto da costa', 'Mapa de pontos de coleta', 'O que foi medido', 'Diário de campo'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('1'), s('Vinte dias\nna areia', 8, 22, 200, 150, tinta, { ...S, entrelinha: 0.92 }), foto('costa-terra', 0, 108, 210, 152, 'Farol sobre as pedras da costa, em tons de terra', 0), t('Contagem de ninhos de tartaruga em 14 km de praia.', 10, 267, 100, 18, tinta, { entrelinha: 1.35 }), t('Dados fictícios', 140, 268, 60, 13, cinza, { alinhamento: 'right' }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('2', papel), s('184 ninhos', 8, 23, 200, 138, papel, S),
      R(`trecho <- c("Barra","Farol","Pedras","Mangue","Vila","Duna alta","Ponta")
ninhos <- c(14,31,8,42,11,55,23)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i"); set.seed(3)
plot.new(); plot.window(c(0,190),c(200,0)); n <- length(ninhos); costa <- function(y) 78+20*sin(y/31)+9*sin(y/13+1); y <- seq(0,200,length.out=400)
for(k in 0:13) lines(costa(y)-7-k*5.6-k^1.5*.5,y,col=adjustcolor("#d9b48f",.62-k*.042),lwd=1.3); polygon(c(costa(y),rep(190,400)),c(y,rev(y)),col="#3b281b",border=NA); lines(costa(y),y,lwd=3,col="${papel}")
lim <- seq(6,194,length.out=n+1); segments(costa(lim),lim,190,lim,col="#5d4635")
for(i in 1:n){ m <- (lim[i]+lim[i+1])/2; a <- runif(ninhos[i],lim[i]+2,lim[i+1]-2); points(costa(a)+3+rexp(ninhos[i],1/7),a,pch=19,cex=1.05,col=adjustcolor("#ff8a4f",.92)); text(150,m-4,trecho[i],adj=c(0,.5),cex=1.35,col="#d9c3a8",family="serif"); text(150,m+6,ninhos[i],adj=c(0,.5),cex=2.7,col="${papel}",family="serif") }`, 10, 72, 190, 200), t('Cada ponto é um ninho. À esquerda, o mar.', 10, 278, 120, 14, '#c9b096'),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'), s('Longe da luz,\nmais ninhos', 8, 23, 200, 118, tinta, S),
      R(`luz <- c(1,2,3,5,8,12,18,25,34,46,60,75)
ninhos <- c(38,41,33,30,26,19,17,11,9,6,3,2)
# desenho
par(bg="${papel}",mar=c(3.4,2.4,.6,0),xaxs="i",yaxs="i")
m <- nls(ninhos~a*exp(-b*luz),start=list(a=max(ninhos),b=.05)); x <- seq(0,max(luz)*1.04,length.out=200); y <- predict(m,list(luz=x)); plot.new(); plot.window(c(0,max(x)),c(0,max(ninhos,y)*1.12))
g <- pretty(ninhos,4); abline(h=g[g>0],col="#d8c6ac"); polygon(c(x,rev(x)),c(y,rep(0,200)),col="#e6cfb0",border=NA); lines(x,y,lwd=4,col="${terra}"); points(luz,ninhos,pch=21,cex=2.2,lwd=2.5,bg="${papel}",col="${tinta}")
mtext(g,2,line=.4,at=g,las=1,cex=1,col="${cinza}"); q <- pretty(x,5); q <- q[q<=max(x)]; mtext(q,1,line=.6,at=q,cex=1,col="${cinza}"); mtext("luz da rua na areia, em lux",1,line=2.1,cex=1.05,col="${cinza}"); text(max(x),max(ninhos)*1.03,"ninhos por quilômetro",adj=c(1,.5),cex=1.2,col="${cinza}")`, 10, 92, 190, 124),
      fio(tinta, 10, 224, 190), ...([['76%', 'dos ninhos em praia escura'], ['1,9 km', 'andados por noite, em média'], ['112', 'ovos por ninho']] as const).flatMap(([a, b], i) => { const x = 9.5 + i * 65; return [s(a, x, 228, 62, 72, terra, { ...S, entrelinha: 1.1 }), t(b, x + 0.5, 256, 50, 15.5, tinta)]; }), t('Contas feitas com 12 pontos de medida.', 10, 279, 120, 13, cinza),
    ],
    [
      caixa(terra, 0, 0, 210, 297), ...alto('4', papel), s('Diário', 8, 22, 200, 158, papel, S), foto('costa-terra', 118, 24, 82, 60, 'Farol sobre as pedras da costa, em tons de terra', 0),
      ...([['3 mar', 'Chegada', 'Vento sul, areia fria. Marcamos 14 trechos com estacas de bambu.'], ['7 mar', 'Primeira noite cheia', 'Onze fêmeas entre 23h e 4h. Uma voltou para o mar sem pôr ovos.'], ['12 mar', 'Chuva', 'Perdemos duas estacas. A Barra ficou um dia sem contagem.'], ['18 mar', 'Conversa na vila', 'Os quiosques aceitaram apagar a luz depois das 22h até maio.'], ['22 mar', 'Fechamento', 'Total de 184 ninhos, 31 a mais que no ano passado.']] as const).flatMap(([a, b, c], i) => { const y = 100 + i * 34; return [fio(papel, 10, y, 190), t(a, 10, y + 5, 30, 16, papel), s(b, 47.5, y + 2, 70, 34, papel, { ...S, entrelinha: 1.1 }), t(c, 122, y + 5, 78, 16, papel, { entrelinha: 1.45 })]; }),
      fio(papel, 10, 270, 190), t('campo@exemplo.com', 10, 277, 90, 15, papel, { peso: 600 }), t('Próxima saída em novembro', 110, 277, 90, 15, papel, { alinhamento: 'right' }),
    ],
  ],
});
