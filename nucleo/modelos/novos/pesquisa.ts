import { R, caixa, chip, fio, letrado, novo, tabela, topo } from './base';

const papel = '#fbfcfe', tinta = '#0b1f45', azul = '#2456d6', cartao = '#e6edfb', cinza = '#5d6b87';
const s = letrado('Newsreader Display'), t = letrado('Inter');
const S = { peso: 300, entrelinha: 1, espacamento: -0.045 };
const alto = (n: string, cor = tinta) => topo(t, ['Instituto Fictício', 'Relatório de pesquisa', '2026', n], cor, cor);

export const pesquisa = novo({
  chave: 'pesquisa',
  nome: 'Relatório de pesquisa',
  descricao: 'Serifa, relevo de linhas e intervalos',
  grupo: 'Básicos',
  para: 'contar o que uma pesquisa perguntou, como fez e o que achou',
  cores: { papel, tinta, destaque: azul, cartao },
  paginas: ['Capa com relevo de linhas', 'Resumo e números da pesquisa', 'Resultados com intervalo de confiança', 'Método, limites e referências'],
  folhas: () => [
    [
      caixa(tinta, 0, 0, 210, 297),
      R(`niveis <- 26
semente <- 4
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i"); set.seed(semente)
x <- seq(0,1,length.out=190); y <- seq(0,1.41,length.out=268); z <- outer(x,y,function(a,b) .25*sin(3*a+2*b))
for(i in 1:11){ cx <- runif(1); cy <- runif(1,0,1.41); s <- runif(1,.10,.26); z <- z+runif(1,-.7,1)*outer(x,y,function(a,b) exp(-((a-cx)^2+(b-cy)^2)/(2*s^2))) }
plot.new(); plot.window(c(0,1),c(0,1.41)); n <- pretty(range(z),niveis); contour(x,y,z,levels=n,add=TRUE,drawlabels=FALSE,col=ifelse(seq_along(n)%%5==0,"#8fb0ff","#35559c"),lwd=ifelse(seq_along(n)%%5==0,2,1))`, 0, 0, 210, 297),
      ...alto('1', papel), s('Quem mora\nperto da água\ndorme melhor', 9, 22, 200, 124, papel, S),
      caixa(papel, 8, 232, 194, 57, 0), t('Estudo com 1.240 pessoas em doze cidades do litoral e do interior, entre 2024 e 2026.', 16, 240, 92, 17, tinta, { entrelinha: 1.45 }), t('Dados fictícios', 16, 275, 60, 13, cinza), s('+38 min', 118, 236, 80, 84, azul, { ...S, alinhamento: 'right', entrelinha: 1.1 }), t('de sono por noite', 118, 270, 76, 15, tinta, { alinhamento: 'right' }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), s('Resumo', 9, 23, 200, 134, tinta, S),
      t('Comparamos pessoas parecidas em idade, renda e trabalho. A única diferença era a distância até um rio, lago ou praia. Quem mora a menos de 500 metros dorme 38 minutos a mais por noite e acorda menos vezes.', 10, 74, 118, 19, tinta, { entrelinha: 1.5 }),
      caixa(azul, 141, 75, 0.6, 62), t('A pergunta', 147, 74, 52, 14, azul, { peso: 600 }), t('Morar perto da água muda o sono?', 147, 81, 52, 17, tinta, { entrelinha: 1.4 }), t('A resposta', 147, 106, 52, 14, azul, { peso: 600 }), t('Sim, e o efeito some depois de 2 km.', 147, 113, 52, 17, tinta, { entrelinha: 1.4 }),
      fio(tinta, 10, 148, 190),
      R(`distancia <- c(0,.25,.5,1,1.5,2,3,4,5)
sono <- c(462,458,449,438,431,424,423,421,422)
erro <- c(9,8,7,6,6,5,6,7,8)
# desenho
par(bg="${papel}",mar=c(3.4,3,.4,0),xaxs="i",yaxs="i")
x <- seq(min(distancia),max(distancia),length.out=300); f <- function(v) spline(distancia,v,xout=x,method="natural")$y; h <- function(v) v/60; plot.new(); plot.window(range(distancia)+c(-.06,.06),h(range(sono-erro,sono+erro)+c(-6,8)))
g <- pretty(h(sono),4); abline(h=g,col="#dce4f3"); mtext(paste0(floor(g),"h",sprintf("%02d",round(g%%1*60))),2,line=.4,at=g,las=1,cex=1,col="${cinza}")
polygon(c(x,rev(x)),h(c(f(sono+erro),rev(f(sono-erro)))),col="${cartao}",border=NA); lines(x,h(f(sono)),lwd=4.5,col="${azul}"); points(distancia,h(sono),pch=21,cex=1.7,lwd=2.5,bg="${papel}",col="${azul}")
d <- 0:max(distancia); mtext(d,1,line=.6,at=d,cex=1,col="${cinza}"); mtext("quilômetros até a água",1,line=2,cex=1,col="${cinza}")`, 10, 154, 190, 112),
      t('Horas de sono por noite. A faixa clara é a margem de erro.', 10, 272, 130, 14, cinza),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'), s('Resultados', 9, 23, 200, 134, tinta, S),
      R(`grupo <- c("Todas as pessoas","Até 35 anos","36 a 59 anos","60 anos ou mais","Trabalha de dia","Trabalha à noite","Casa com barulho","Casa silenciosa")
efeito <- c(38,24,41,52,40,12,47,31)
margem <- c(7,12,10,13,8,16,12,11)
# desenho
par(bg="${papel}",mar=c(3,0,0,0),xaxs="i",yaxs="i")
n <- length(efeito); a <- min(0,efeito-margem); b <- max(efeito+margem); esc <- function(v) 66+(v-a)/(b-a)*100; plot.new(); plot.window(c(0,190),c(n,0))
rect(0,0,190,1,col="${cartao}",border=NA); g <- pretty(c(a,b),5); g <- g[g>=a&g<=b]; segments(esc(g),0,esc(g),n,col="#d5dff2"); segments(esc(0),0,esc(0),n,lwd=2.4,col="${tinta}")
for(i in 1:n){ y <- i-.5; forte <- efeito[i]-margem[i]>0; cor <- if(forte) "${azul}" else "#9aa7bf"; text(3,y,grupo[i],adj=c(0,.5),cex=1.3,font=if(i==1) 2 else 1,col="${tinta}")
  segments(esc(efeito[i]-margem[i]),y,esc(efeito[i]+margem[i]),y,lwd=6,lend=1,col=adjustcolor(cor,.35)); points(esc(efeito[i]),y,pch=if(i==1) 18 else 19,cex=if(i==1) 3.6 else 2.2,col=cor); text(187,y,paste0("+",efeito[i]),adj=c(1,.5),cex=1.6,font=if(i==1) 2 else 1,col=cor) }
mtext(g,1,line=.6,at=esc(g),cex=1,col="${cinza}")`, 10, 74, 190, 130), t('Minutos a mais de sono. Se o traço encosta no zero, a diferença pode ser acaso.', 10, 208, 150, 14, cinza),
      caixa(tinta, 8, 222, 95.5, 67), s('Mais idade,\nmais efeito', 14, 226, 86, 54, papel, S), t('Acima dos 60 anos, a diferença chega a 52 minutos.', 15, 265, 74, 15.5, papel), caixa(cartao, 106.5, 222, 95.5, 67), s('Turno da noite\nfica de fora', 112.5, 226, 90, 50, tinta, S), t('Quem dorme de dia não ganhou nada que a pesquisa conseguisse medir.', 113.5, 265, 78, 15.5, tinta),
    ],
    [
      caixa(cartao, 0, 0, 210, 297), ...alto('4'), s('Como fizemos', 9, 23, 200, 120, tinta, S),
      ...([['1', 'Sorteio', '1.240 pessoas entre 18 e 84 anos, em doze cidades.'], ['2', 'Pulseira', 'Cada pessoa usou um medidor de sono por 21 noites.'], ['3', 'Pares', 'Juntamos quem mora perto e longe com a mesma idade, renda e trabalho.'], ['4', 'Conta', 'Modelo misto, com a cidade como efeito aleatório.']] as const).flatMap(([n, a, b], i) => { const x = 10 + (i % 2) * 97, y = 70 + Math.floor(i / 2) * 44; return [fio(tinta, x, y, 93), s(n, x - 0.5, y + 1, 20, 62, azul, { ...S, entrelinha: 1.1 }), t(a, x + 22, y + 5, 66, 18, tinta, { peso: 600 }), t(b, x + 22, y + 13, 68, 15.5, tinta, { entrelinha: 1.45 })]; }),
      caixa(papel, 8, 164, 194, 58), t('Quem participou', 15, 169, 80, 14, azul, { peso: 600 }), tabela([['Grupo', 'Pessoas', 'Idade média', 'Sono'], ['Até 500 m', '412', '46', '7h36'], ['De 500 m a 2 km', '408', '45', '7h14'], ['Mais de 2 km', '420', '46', '7h02']], 15, 178, 180, tinta, 17, 'Inter'),
      t('Limites', 10, 232, 60, 14, azul, { peso: 600 }), t('Não medimos luz nem temperatura do quarto. As cidades têm até 200 mil habitantes: não vale para capitais.', 10, 239, 88, 15.5, tinta), t('Referências', 107, 232, 60, 14, azul, { peso: 600 }), t('Autora fictícia, A. (2023). Título do artigo. Revista, 12(3), 45–61.\nAutor fictício, B. (2024). Título do livro. Editora.', 107, 239, 93, 14.5, tinta, { entrelinha: 1.5 }), chip('Dados e código sob pedido', 10, 274, 70, papel, tinta, 14),
    ],
  ],
});
