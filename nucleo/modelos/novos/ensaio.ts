import { R, caixa, contorno, fio, letrado, novo, tabela } from './base';

const papel = '#eceded', tinta = '#1d1f21', laranja = '#ff6a00', cartao = '#dcdedf', cinza = '#63686c';
const m = letrado('IBM Plex Mono'), t = letrado('IBM Plex Sans');
const T = { peso: 500, entrelinha: 1, espacamento: -0.05 };
const alto = (nome: string, n: string, cor = tinta) => [m('RT-118', 10, 11, 30, 13, cor, { peso: 600 }), m(nome, 50, 11, 90, 13, cor), m(n, 160, 11, 40, 13, cor, { alinhamento: 'right', peso: 600 }), fio(cor, 10, 18, 190)];

export const ensaio = novo({
  chave: 'ensaio',
  nome: 'Relatório técnico',
  descricao: 'Letra de máquina e curva de ensaio cotada',
  grupo: 'Profissionais',
  para: 'registrar um ensaio, com curva, medidas e conclusão',
  cores: { papel, tinta, destaque: laranja, cartao },
  paginas: ['Capa com ficha do ensaio', 'Curva cotada', 'Medidas de cada peça', 'Conclusão e assinaturas'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('RELATÓRIO TÉCNICO', 'REV. 0'), t('Ensaio de\ntração', 7.5, 22, 200, 160, tinta, { ...T, entrelinha: 0.95 }),
      R(`carga <- c(0,8,16,24,31,35,36.5,37.4,38.6,40.2,41.5,42.3,42.6,42.1,40.4,37)
# desenho
par(bg="${laranja}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(carga); plot.new(); plot.window(c(0,1),c(0,max(carga)*1.12)); x <- (seq_len(n)-1)/(n-1); z <- seq(0,1,length.out=300); y <- pmax(0,spline(x,carga,xout=z)$y)
for(k in seq(.04,1,.04)) lines(z*(.3+.7*k),y*k,lwd=1+2.6*(k>.99),col=adjustcolor("${tinta}",.25+.75*k^3))`, 10, 112, 190, 116),
      ...([['PEÇA', 'Barra de aço 10 mm'], ['NORMA', 'ISO 6892-1'], ['MÁQUINA', 'Universal, 100 kN'], ['DATA', '9 de junho de 2026']] as const).flatMap(([a, b], i) => { const x = 10 + (i % 2) * 97, y = 236 + Math.floor(i / 2) * 20; return [fio(tinta, x, y, 93), m(a, x, y + 4, 26, 12.5, cinza), t(b, x + 28, y + 3, 64, 17, tinta, { peso: 500 })]; }), fio(tinta, 10, 276, 190), m('LABORATÓRIO FICTÍCIO. DADOS FICTÍCIOS.', 10, 280, 150, 12.5, cinza),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('CURVA', '2', papel), t('Rompeu a 541 MPa', 8.5, 23, 200, 86, papel, T),
      R(`deformacao <- c(0,.1,.2,.25,.4,1,2,4,6,8,10,12,14,16,18,19.5)
tensao <- c(0,205,408,452,455,458,466,489,508,522,532,538,541,534,508,470)
# desenho
par(bg="${tinta}",mar=c(3.6,3.4,.6,.4),xaxs="i",yaxs="i",family="mono")
n <- length(tensao); plot.new(); plot.window(c(0,max(deformacao)*1.08),c(0,max(tensao)*1.2)); gx <- pretty(deformacao,6); gy <- pretty(tensao,6); abline(v=gx,h=gy,col="#33373a")
f <- approxfun(deformacao,tensao); x <- c(seq(0,.5,.005),seq(.5,max(deformacao),.05)); s <- splinefun(deformacao[-(1:4)],tensao[-(1:4)],method="monoH.FC"); y <- ifelse(x<=.4,f(x),s(x)); lines(x,y,lwd=5,col="${laranja}")
i <- which.max(tensao); esc <- which(diff(tensao)/diff(deformacao)<100)[1]; pt <- c(esc,i,n); rot <- c("escoamento","máxima","ruptura")
for(k in 1:3){ p <- pt[k]; points(deformacao[p],tensao[p],pch=21,cex=2,lwd=2.5,bg="${tinta}",col="${papel}"); segments(deformacao[p],tensao[p]-14,deformacao[p],0,lty=3,col="#8d9499") }
text(deformacao[esc]+.5,tensao[esc]-34,paste0(rot[1],"\\n",tensao[esc]," MPa"),adj=c(0,1),cex=1.3,col="${papel}"); text(deformacao[i],tensao[i]+48,paste0(rot[2],"\\n",tensao[i]," MPa"),cex=1.3,col="${papel}"); text(deformacao[n]-.3,tensao[n]-40,paste0(rot[3],"\\n",format(deformacao[n],decimal.mark=","),"%"),adj=c(1,1),cex=1.3,col="${papel}")
a <- max(tensao)*.09; arrows(0,a,deformacao[n],a,code=3,length=.09,lwd=1.5,col="${laranja}"); rect(deformacao[n]/2-3.4,a-14,deformacao[n]/2+3.4,a+14,col="${tinta}",border=NA); text(deformacao[n]/2,a,"alongamento",cex=1.1,col="${laranja}")
mtext(gx,1,line=.7,at=gx,cex=1,col="#8d9499"); mtext(gy,2,line=.5,at=gy,las=1,cex=1,col="#8d9499"); mtext("deformação, em %",1,line=2.2,cex=1.05,col="#8d9499")`, 10, 60, 190, 184),
      m('TENSÃO EM MPa. MÉDIA DE CINCO BARRAS.', 10, 250, 150, 12.5, '#8d9499'), fio('#4a4f52', 10, 262, 190), t('A barra avisa antes de romper: estica quase um quinto do tamanho.', 10, 267, 150, 20, papel, { peso: 500, entrelinha: 1.35 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('MEDIDAS', '3'), t('Cinco barras', 8, 23, 200, 118, tinta, T), tabela([['Barra', 'Diâmetro', 'Escoamento', 'Máxima', 'Alonga'], ['B1', '10,02', '451', '538', '19,8%'], ['B2', '9,98', '458', '544', '19,1%'], ['B3', '10,01', '455', '541', '19,6%'], ['B4', '9,97', '449', '536', '20,2%'], ['B5', '10,00', '462', '546', '18,8%'], ['Média', '10,00', '455', '541', '19,5%']], 10, 70, 190, tinta, 18, 'IBM Plex Mono'),
      R(`barra <- c("B1","B2","B3","B4","B5")
maxima <- c(538,544,541,536,546)
minimo <- 500
# desenho
par(bg="${papel}",mar=c(2.4,0,1.2,0),xaxs="i",yaxs="i",family="mono")
n <- length(maxima); r <- c(minimo-12,max(maxima)+10); plot.new(); plot.window(c(0,n),r); rect(0,r[1],n,minimo,col="${cartao}",border=NA); segments(0,minimo,n,minimo,lwd=2,lty=2,col="${tinta}"); text(.04,minimo-6,paste("mínimo da norma:",minimo,"MPa"),adj=c(0,.5),cex=1.15,col="${cinza}")
segments(0,mean(maxima),n,mean(maxima),col="${laranja}",lwd=1.5); segments(1:n-.5,minimo,1:n-.5,maxima,lwd=2,col="${tinta}"); points(1:n-.5,maxima,pch=22,cex=2.6,lwd=2,bg="${laranja}",col="${tinta}"); text(1:n-.42,maxima+ifelse(maxima>=mean(maxima),5.5,-6),maxima,adj=c(0,.5),cex=1.5,font=2,col="${tinta}"); mtext(barra,1,line=.8,at=1:n-.5,cex=1.15,col="${cinza}")`, 10, 150, 190, 106), m('TENSÃO MÁXIMA DE CADA BARRA. RISCO LARANJA: MÉDIA.', 10, 260, 190, 12.5, cinza), m('DIÂMETRO EM mm, TENSÕES EM MPa.', 10, 267, 190, 12.5, cinza),
    ],
    [
      caixa(laranja, 0, 0, 210, 297), ...alto('CONCLUSÃO', '4'), t('Aprovado', 7, 22, 202, 158, tinta, T),
      ...([['Resistência', '8% acima do mínimo da norma, com variação de 10 MPa entre barras.'], ['Alongamento', '19,5% na média. A norma pede 12%.'], ['Superfície', 'Ruptura em taça e cone, sem trinca antes do ensaio.'], ['Recomendação', 'Liberar o lote 118. Repetir o ensaio a cada 20 toneladas.']] as const).flatMap(([a, b], i) => [fio(tinta, 10, 84 + i * 31, 190), t(a, 9.6, 89 + i * 31, 84, 32, tinta, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), t(b, 100, 90 + i * 31, 98, 17.5, tinta, { entrelinha: 1.4 })]),
      fio(tinta, 10, 208, 190), contorno(tinta, 10, 220, 92, 50, 0, 1.5), contorno(tinta, 108, 220, 92, 50, 0, 1.5), m('ENSAIOU', 14, 224, 60, 12.5, tinta, { peso: 600 }), m('CONFERIU', 112, 224, 60, 12.5, tinta, { peso: 600 }), fio(tinta, 14, 256, 84), fio(tinta, 112, 256, 84), m('NOME E REGISTRO', 14, 259, 80, 12, tinta), m('NOME E REGISTRO', 112, 259, 80, 12, tinta), m('LAB@EXEMPLO.COM', 10, 278, 90, 13, tinta, { peso: 600 }),
    ],
  ],
});
