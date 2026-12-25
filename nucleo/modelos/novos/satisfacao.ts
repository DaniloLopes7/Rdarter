import { R, TITULO, caixa, chip, fio, letrado, novo, topo } from './base';

const papel = '#ffd60a', tinta = '#121212', branco = '#fffbe8', cartao = '#f2c500', fraco = '#a7a08a';
const t = letrado('Inter');
const alto = (n: string, cor = tinta) => topo(t, ['Hotel Fictício', 'Satisfação do cliente', 'Junho de 2026', n], cor, cor);

export const satisfacao = novo({
  chave: 'satisfacao',
  nome: 'Satisfação do cliente',
  descricao: 'Régua de 0 a 10 e nuvem de pontos',
  grupo: 'Profissionais',
  para: 'mostrar a nota dos clientes e o que muda essa nota',
  cores: { papel, tinta, destaque: branco, cartao },
  paginas: ['Capa com a nota gigante', 'Cada resposta em um ponto', 'O que pesa na nota', 'O que disseram e o que muda'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('1'), t('8,4', 0, 12, 210, 500, tinta, { peso: 600, entrelinha: 1, espacamento: -0.08 }), t('de 10, com 160 respostas.\nEra 7,9 no ano passado.', 9.5, 156, 190, 42, tinta, { peso: 500, entrelinha: 1.15, espacamento: -0.045 }),
      R(`nota <- 8.4
antes <- 7.9
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-.25,10.25),c(0,10)); s <- seq(0,10,.1); inteiro <- abs(s-round(s))<1e-9; meio <- abs(s*2-round(s*2))<1e-9
segments(s,0,s,ifelse(inteiro,4.6,ifelse(meio,3.2,2.1)),lwd=ifelse(inteiro,3,1.3),lend=1,col="${tinta}"); text(0:10,5.7,0:10,cex=1.35,font=2,col="${tinta}")
rect(antes,0,nota,4.6,col=adjustcolor("${tinta}",.18),border=NA); polygon(nota+c(-.22,.22,0),c(9.6,9.6,7),col="${tinta}",border=NA); segments(nota,0,nota,7.4,lwd=5,lend=1,col="${tinta}")`, 8, 212, 194, 62), t('Dados fictícios', 10, 280, 60, 13, tinta),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('2', branco), t('160 pessoas,\n160 pontos', 8.5, 20, 200, 116, branco, TITULO),
      R(`nota <- 0:10
pessoas <- c(0,0,1,1,2,4,8,15,33,60,36)
# desenho
par(bg="${tinta}",mar=c(2.8,0,0,0),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-.5,10.5),c(0,1)); u <- par("pin"); passo <- .5*.56; k <- passo/11*u[1]/u[2]; cor <- function(i) if(i<7) "#ff5a3c" else if(i<9) "#8a8468" else "${papel}"
for(i in seq_along(nota)){ q <- pessoas[i]; if(q>0) for(j in 1:q){ l <- (j-1)%/%3; p <- (j-1)%%3; points(nota[i]+(p-1)*passo,k*.62+l*k*1.02,pch=19,cex=2.25,col=cor(nota[i])) }
  text(nota[i],k*.62+ceiling(q/3)*k*1.02+k*.35,q,cex=1.35,font=2,col="${branco}") }
mtext(nota,1,line=1.1,at=nota,cex=1.35,font=2,col="${branco}")`, 10, 100, 190, 128),
      ...([['60%', 'deram 9 ou 10. Contam para os amigos', papel, tinta], ['30%', 'deram 7 ou 8. Voltam se der', '#33301f', branco], ['10%', 'deram 6 ou menos. Falam mal', '#ff5a3c', tinta]] as const).flatMap(([a, b, f, c], i) => { const x = 8 + i * 65.7; return [caixa(f, x, 236, 62.6, 53, 24), t(a, x + 6.5, 240, 54, 58, c, { peso: 500, espacamento: -0.055, entrelinha: 1.1 }), t(b, x + 7, 265, 50, 14.5, c)]; }),
    ],
    [
      caixa(branco, 0, 0, 210, 297), ...alto('3'), t('O que pesa', 8.5, 20, 200, 134, tinta, TITULO),
      R(`tema <- c("Limpeza","Barulho","Café da manhã","Cama","Recepção","Internet","Preço","Piscina")
nota <- c(9.3,6.1,8.8,9.0,8.9,6.8,7.6,8.2)
peso <- c(88,81,57,71,42,66,57,18)
# desenho
par(bg="${branco}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(5.3,10),c(0,100)); mx <- 7.8; my <- 50; rect(5.3,my,mx,100,col="${papel}",border=NA); segments(mx,0,mx,100,col="${tinta}"); segments(5.3,my,10,my,col="${tinta}")
text(5.4,96,"consertar já",adj=c(0,.5),cex=1.5,font=2,col="${tinta}"); text(9.95,96,"não estragar",adj=c(1,.5),cex=1.5,font=2,col="${tinta}"); text(5.4,4,"pode esperar",adj=c(0,.5),cex=1.5,font=2,col="${fraco}"); text(9.95,4,"está bom assim",adj=c(1,.5),cex=1.5,font=2,col="${fraco}")
q <- nota<mx&peso>my; points(nota,peso,pch=19,cex=3.4,col="${tinta}"); points(nota[q],peso[q],pch=19,cex=1.5,col="${papel}"); lado <- ifelse(nota>9.1|nchar(tema)>10|(nota<mx&nota>7.2),1,0)
for(i in seq_along(tema)) text(nota[i]+c(.13,-.13)[lado[i]+1],peso[i],paste0(tema[i],"  ",format(nota[i],nsmall=1,decimal.mark=",")),adj=c(lado[i],.5),cex=1.4,col="${tinta}")`, 10, 74, 190, 176),
      fio(tinta, 10, 256, 190), t('Para a direita: nota mais alta. Para cima: mais importante para a nota final.', 10, 261, 90, 14.5, '#5f5a48'), t('Barulho, internet e preço derrubam a nota. O resto segura.', 112, 261, 88, 18, tinta, { peso: 500, entrelinha: 1.35 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('4'), t('“Dormi mal,\nmas voltaria\npelo café.”', 5.5, 20, 204, 118, tinta, TITULO), t('Hóspede do quarto 204. Fala fictícia.', 10, 120, 120, 15.5, tinta),
      caixa(tinta, 8, 138, 194, 120, 26), t('O que muda', 15.5, 145, 120, 44, branco, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }),
      ...([['Janela dupla nos quartos da rua', 'agosto'], ['Internet nova em todos os andares', 'setembro'], ['Quarto silencioso na hora da reserva', 'já vale'], ['Pergunta única na saída: o que faltou?', 'julho']] as const).flatMap(([a, b], i) => [fio('#3b3826', 16, 171 + i * 21, 178), t(a, 16, 177 + i * 21, 124, 20, branco, { peso: 500, espacamento: -0.02, entrelinha: 1.3 }), chip(b, 158, 177 + i * 21, 38, tinta, papel, 14)]),
      t('Nova medição em dezembro', 10, 272, 90, 16, tinta, { peso: 600 }), t('hotel@exemplo.com', 110, 272, 90, 16, tinta, { alinhamento: 'right' }),
    ],
  ],
});
