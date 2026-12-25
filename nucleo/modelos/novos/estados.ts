import { R, TITULO, caixa, fio, letrado, novo, tabela, topo } from './base';

const papel = '#e9f3f3', tinta = '#04262e', petroleo = '#0f7983', cartao = '#cfe5e5', fraco = '#8fb6ba';
const t = letrado('Hanken Grotesk');
const T = { ...TITULO, espacamento: -0.05 };
const alto = (n: string, cor = tinta) => topo(t, ['Centro de Dados Públicos', 'Comparação de estados', '2026', n], cor, cor);
const dados = `sigla <- c("RR","AP","AM","PA","MA","PI","CE","RN","AC","RO","MT","TO","BA","PE","PB","MS","GO","DF","SE","AL","SP","MG","ES","PR","RJ","SC","RS")
valor <- c(41,38,35,44,47,52,63,58,43,55,66,57,54,60,59,68,70,81,56,49,77,72,74,79,65,83,76)`;

export const estados = novo({
  chave: 'estados',
  nome: 'Comparação de estados',
  descricao: 'Mapa do Brasil em quadrados',
  grupo: 'Profissionais',
  para: 'comparar os 27 estados em um mesmo indicador',
  cores: { papel, tinta, destaque: petroleo, cartao },
  paginas: ['Capa com o mapa em quadrados', 'Os 27 estados em ordem', 'As cinco regiões', 'Como foi medido'],
  folhas: () => [
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('1', papel), t('27 respostas\ndiferentes', 8, 19, 200, 130, papel, T),
      R(`${dados}
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
col <- c(RR=3,AP=5,AM=3,PA=4,MA=5,PI=6,CE=7,RN=8,AC=2,RO=3,MT=4,TO=5,BA=6,PE=7,PB=8,MS=4,GO=5,DF=6,SE=7,AL=8,SP=5,MG=6,ES=7,PR=5,RJ=6,SC=5,RS=5); lin <- c(RR=1,AP=1,AM=2,PA=2,MA=2,PI=2,CE=2,RN=2,AC=3,RO=3,MT=3,TO=3,BA=3,PE=3,PB=3,MS=4,GO=4,DF=4,SE=4,AL=4,SP=5,MG=5,ES=5,PR=6,RJ=6,SC=7,RS=8)
plot.new(); plot.window(c(1,8),c(8,0)); r <- range(valor); k <- round((valor-r[1])/diff(r)*98)+1; cor <- colorRampPalette(c("#0b3a43","${petroleo}","#5ec7c4","#d9fff2"))(99)
x <- col[sigla]-1; y <- lin[sigla]-1; rect(x+.03,y+.03,x+.97,y+.97,col=cor[k],border=NA); f <- ifelse(k>52,"${tinta}","${papel}")
text(x+.13,y+.2,sigla,adj=c(0,.5),cex=1.05,font=2,col=f); text(x+.12,y+.66,valor,adj=c(0,.5),cex=2.3,col=f)`, 10, 92, 190, 188),
      t('De cada 100 pessoas, quantas marcam consulta em até 7 dias. Dados fictícios.', 10, 246, 58, 15.5, fraco, { entrelinha: 1.5 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Do primeiro\nao último', 8, 19, 200, 110, tinta, T),
      R(`${dados}
# desenho
par(bg="${papel}",mar=c(0,0,1.8,0),xaxs="i",yaxs="i")
o <- order(-valor); n <- length(valor); m <- mean(valor); plot.new(); plot.window(c(0,100),c(n+.7,.3)); r <- range(valor); esc <- function(v) 10+(v-r[1]+6)/(diff(r)+10)*88
segments(8,1:n,esc(valor[o]),1:n,col="#bcd8d9",lwd=1.4); segments(esc(m),.3,esc(m),n+.7,lty=2,lwd=1.6,col="${tinta}"); mtext(paste("média",round(m)),3,line=.3,at=esc(m),cex=1,font=2,col="${tinta}")
points(esc(valor[o]),1:n,pch=19,cex=2.5,col=ifelse(valor[o]>=m,"${petroleo}","#e58a5b")); text(esc(valor[o]),1:n,valor[o],cex=.82,font=2,col="${papel}"); text(0,1:n,sigla[o],adj=c(0,.5),cex=1.12,font=2,col="${tinta}")`, 10, 80, 190, 194),
      t('Azul: acima da média. Laranja: abaixo.', 10, 278, 120, 14, '#4d6c70'),
    ],
    [
      caixa(petroleo, 0, 0, 210, 297), ...alto('3', papel), t('Dentro da região\nmuda muito', 8, 19, 200, 98, papel, T),
      R(`${dados}
# desenho
par(bg="${petroleo}",mar=rep(0,4),xaxs="i",yaxs="i")
reg <- list(Norte=c("RR","AP","AM","PA","AC","RO","TO"),Nordeste=c("MA","PI","CE","RN","PB","PE","AL","SE","BA"),"Centro-Oeste"=c("MT","MS","GO","DF"),Sudeste=c("SP","MG","ES","RJ"),Sul=c("PR","SC","RS"))
plot.new(); plot.window(c(0,190),c(5,0)); names(valor) <- sigla; r <- range(valor); esc <- function(v) 8+(v-r[1])/diff(r)*172
for(i in 1:5){ v <- valor[reg[[i]]]; y <- i-.36; segments(0,i-1+.01,190,i-1+.01,col="#4fa3aa"); text(0,i-.8,names(reg)[i],adj=c(0,.5),cex=1.7,font=2,col="${papel}"); text(190,i-.8,paste("média",round(mean(v))),adj=c(1,.5),cex=1.3,col="${papel}")
  segments(esc(min(v)),y,esc(max(v)),y,lwd=20,col="#0a5f68"); points(esc(v),rep(y,length(v)),pch=19,cex=1.7,col="#a9dcdb"); points(esc(mean(v)),y,pch=23,cex=2.1,bg="${papel}",col="${papel}")
  p <- c(which.min(v),which.max(v)); text(esc(v[p]),y+.24,paste(names(v)[p],v[p]),cex=1.05,col="${papel}",adj=c(.5,.5)) }`, 10, 77, 190, 184), t('Losango: média da região. Bolas: cada estado.', 10, 266, 100, 14.5, papel),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('4'), t('Como medimos', 8, 19, 200, 110, tinta, T),
      ...([['O que', 'Pessoas que pediram consulta com clínico geral e foram atendidas em até sete dias.'], ['Quando', 'Pedidos feitos entre janeiro e abril de 2026.'], ['Quem', 'Amostra de 400 pedidos em cada estado, sorteados.'], ['Cuidado', 'Diferença menor que 5 pontos entre dois estados pode ser só acaso.']] as const).flatMap(([a, b], i) => [fio(tinta, 10, 68 + i * 26, 190), t(a, 10, 73 + i * 26, 50, 26, petroleo, { peso: 500, espacamento: -0.03, entrelinha: 1.2 }), t(b, 74, 73.5 + i * 26, 124, 18, tinta, { entrelinha: 1.4 })]),
      caixa(cartao, 8, 180, 194, 109, 24), t('Subiram mais desde 2024', 16, 187, 170, 30, tinta, { peso: 500, espacamento: -0.035, entrelinha: 1.15 }), tabela([['Estado', '2024', '2026', 'Mudança'], ['Ceará', '51', '63', '+12'], ['Piauí', '42', '52', '+10'], ['Santa Catarina', '74', '83', '+9'], ['Paraíba', '51', '59', '+8'], ['Goiás', '63', '70', '+7']], 16, 206, 178, tinta, 17, 'Hanken Grotesk'),
    ],
  ],
});
