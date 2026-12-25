import { R, TITULO, caixa, chip, fio, letrado, novo } from './base';

const papel = '#f1efee', tinta = '#262324', coral = '#ff6b57', cartao = '#dedad8';
const t = letrado('DM Sans');
const T = { ...TITULO, espacamento: -0.055 };
const pe = (n: string, cor = tinta) => [t('Cinema da Praça', 12, 195, 60, 12.5, cor, { peso: 600 }), t('Análise de público', 110, 195, 80, 12.5, cor), t(n, 255, 195, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];
const dados = `idade <- c("até 14","15 a 19","20 a 24","25 a 29","30 a 34","35 a 39","40 a 44","45 a 49","50 a 59","60 ou mais")
mulheres <- c(4.1,6.2,8.4,8.9,7.1,5.6,4.4,3.6,4.2,5.8)
homens <- c(4.4,5.9,6.8,6.6,5.2,4.1,3.3,2.4,1.9,1.1)`;

export const publico = novo({
  chave: 'publico',
  nome: 'Análise de público',
  descricao: 'Pirâmide de idades, horários e perfis',
  grupo: 'Profissionais',
  para: 'mostrar quem é o público, quando vem e o que quer',
  cores: { papel, tinta, destaque: coral, cartao },
  paginas: ['Capa com a pirâmide', 'Pirâmide de idades com números', 'Dia e hora de maior movimento', 'Três perfis'],
  deitado: true,
  folhas: () => [
    [
      caixa(coral, 0, 0, 297, 210),
      R(`${dados}
# desenho
par(bg="${coral}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(idade); m <- max(mulheres,homens); plot.new(); plot.window(c(-m,m),c(0,n)); y <- 1:n-1
rect(-homens,y+.05,-.06,y+.95,col="${tinta}",border=NA); rect(.06,y+.05,mulheres,y+.95,col="${papel}",border=NA)`, 122, 12, 163, 172),
      t('Quem\nvem ao\ncinema', 9.5, 12, 150, 126, tinta, T), t('4.200 ingressos com cadastro, de janeiro a maio de 2026. Dados fictícios.', 12, 158, 78, 16, tinta, { entrelinha: 1.45 }), ...pe('1'),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Mais mulheres\ndepois dos 45', 10.5, 11, 120, 62, tinta, T), t('Entre 20 e 29 anos está quase um terço da sala. Depois dos 45, são mais de duas mulheres para cada homem.', 12, 66, 80, 18, tinta, { entrelinha: 1.45 }), fio(tinta, 12, 112, 80), t('58%', 11, 116, 90, 100, '#d9452f', { peso: 500, espacamento: -0.06, entrelinha: 1.1 }), t('dos ingressos são de mulheres', 12, 158, 80, 17, tinta),
      R(`${dados}
# desenho
par(bg="${papel}",mar=c(0,0,2,0),xaxs="i",yaxs="i")
n <- length(idade); m <- max(mulheres,homens); g <- m*.3; plot.new(); plot.window(c(-m*1.27-g,m*1.27+g),c(0,n)); y <- 1:n-1; f <- function(v) paste0(format(v,nsmall=1,decimal.mark=",",trim=TRUE),"%")
rect(-g-homens,y+.08,-g,y+.92,col="${tinta}",border=NA); rect(g,y+.08,g+mulheres,y+.92,col="${coral}",border=NA); text(0,y+.5,idade,cex=1.2,font=2,col="${tinta}")
text(-g-homens-m*.02,y+.5,f(homens),adj=c(1,.5),cex=1.15,col="${tinta}"); text(g+mulheres+m*.02,y+.5,f(mulheres),adj=c(0,.5),cex=1.15,col="${tinta}"); mtext("homens",3,line=.5,at=-g,adj=1,cex=1.15,font=2,col="${tinta}"); mtext("mulheres",3,line=.5,at=g,adj=0,cex=1.15,font=2,col="${coral}")`, 112, 10, 176, 176), ...pe('2'),
    ],
    [
      caixa(tinta, 0, 0, 297, 210), t('Quinta às 19h é a nova sexta', 10.5, 11, 280, 68, papel, T),
      R(`dia <- c("seg","ter","qua","qui","sex","sáb","dom")
hora <- c("14h","15h","16h","17h","18h","19h","20h","21h","22h")
seg <- c(4,6,8,12,18,22,20,14,6)
ter <- c(5,6,9,14,20,26,24,15,6)
qua <- c(12,18,22,30,41,48,44,30,14)
qui <- c(6,9,14,26,58,92,81,52,22)
sex <- c(8,12,18,30,52,78,84,76,48)
sab <- c(34,46,58,66,72,84,88,80,55)
dom <- c(52,64,72,70,61,48,36,20,8)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
M <- rbind(seg,ter,qua,qui,sex,sab,dom); a <- nrow(M); b <- ncol(M); plot.new(); plot.window(c(-.75,b),c(a,-.55)); cor <- colorRampPalette(c("#373233","#7a3f39","${coral}","#ffd9d2"))(101)
for(i in 1:a) for(j in 1:b){ v <- M[i,j]; rect(j-.975,i-.96,j-.025,i-.04,col=cor[v+1],border=NA); text(j-.5,i-.5,v,cex=1.5,font=if(v==max(M)) 2 else 1,col=if(v>48) "${tinta}" else "#cfc7c5") }
text(-.72,1:a-.5,dia,adj=c(0,.5),cex=1.45,font=2,col="${papel}"); text(1:b-.5,-.27,hora,cex=1.25,col="#b9b0ae")`, 12, 44, 273, 132), t('Lugares ocupados, em %. Média de janeiro a maio.', 12, 180, 120, 14, '#b9b0ae'), ...pe('3', papel),
    ],
    [
      caixa(papel, 0, 0, 297, 210),
      ...([['A dupla da quinta', '34%', 'Sai do trabalho e vai direto. Quer sessão às 19h e algo para comer que não seja doce.', ['20 a 34 anos', 'compra no celular'], coral, tinta], ['A família do domingo', '29%', 'Chega cedo, senta no meio e volta se o banheiro estiver limpo.', ['3 a 5 lugares', 'compra na porta'], tinta, papel], ['Quem vê tudo', '11%', 'Vem sozinha, três vezes por mês. Sabe o nome do diretor e do bilheteiro.', ['50 anos ou mais', 'tem o cartão'], cartao, tinta]] as const).flatMap(([a, b, c, d, f, k], i) => { const x = 8 + i * 94.6; return [caixa(f, x, 8, 91.8, 180, 28), t(b, x + 6.5, 12, 84, 108, k, { peso: 500, espacamento: -0.06, entrelinha: 1.1 }), t(a, x + 7.5, 70, 78, 40, k, { peso: 500, espacamento: -0.045, entrelinha: 1.08 }), fio(k, x + 8, 104, 76), t(c, x + 8, 110, 74, 17.5, k, { entrelinha: 1.45 }), ...d.map((v, j) => chip(v, x + 8, 156 + j * 12, 60, k, '', 14, 'DM Sans'))]; }), ...pe('4'),
    ],
  ],
});
