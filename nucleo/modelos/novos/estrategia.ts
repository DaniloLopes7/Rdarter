import { ICONES, R, TITULO, caixa, chip, fio, icone, letrado, novo } from './base';

const papel = '#eaf9f5', tinta = '#06282c', agua = '#6fdcc9', cartao = '#c8efe6', cinza = '#476a6b';
const t = letrado('Hanken Grotesk');
const T = { ...TITULO, espacamento: -0.05 };
const pe = (n: string, cor = tinta) => [t('Rede Mangue', 12, 195, 60, 12.5, cor, { peso: 600 }), t('Estratégia 2026 a 2028', 110, 195, 80, 12.5, cor), t(n, 255, 195, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];

export const estrategia = novo({
  chave: 'estrategia',
  nome: 'Estratégia',
  descricao: 'Três círculos, escolhas e horizontes',
  grupo: 'Artísticos',
  para: 'explicar onde a organização vai pôr energia nos próximos anos',
  cores: { papel, tinta, destaque: agua, cartao },
  paginas: ['Capa com círculos em linha', 'Onde os três círculos se cruzam', 'O que sim e o que não', 'Três horizontes'],
  deitado: true,
  folhas: () => [
    [
      caixa(agua, 0, 0, 297, 210),
      R(`voltas <- 26
# desenho
par(bg="${agua}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-105,105),c(-105,105)); r <- seq(4,98,length.out=voltas); a <- seq(0,2*pi,length.out=400)
for(i in 1:voltas){ d <- (98-r[i])*.62; lines(d*cos(2.3)+r[i]*cos(a),d*sin(2.3)+r[i]*sin(a),lwd=2.2,col="${tinta}") }`, 112, 12, 178, 178),
      t('Menos\nfrentes,\nmais fundo', 10, 12, 130, 90, tinta, T), t('Plano de três anos para uma rede de escolas de mergulho e proteção do mangue. Dados fictícios.', 12, 158, 76, 15.5, tinta, { entrelinha: 1.45 }), ...pe('1'),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Só vale onde\nos três se\ncruzam', 10.5, 11, 96, 56, tinta, T),
      R(`circulo <- c("O que sabemos\\nfazer","O que alguém\\npaga","O que o mangue\\nprecisa")
centro <- "Escola de\\nmergulho"
pares <- c("Passeio\\nde barco","Mutirão\\nde limpeza","Consultoria\\nde licença")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-96,96),c(-103,83)); r <- 54; d <- 34; g <- c(2.618,.5236,-1.5708); x <- d*cos(g); y <- d*sin(g)
cor <- c("${agua}","#f3c969","#2f7f86"); a <- seq(0,2*pi,length.out=300)
for(i in 1:3) polygon(x[i]+r*cos(a),y[i]+r*sin(a),col=adjustcolor(cor[i],.62),border=NA)
for(i in 1:3) lines(x[i]+r*cos(a),y[i]+r*sin(a),lwd=2,col="${tinta}")
symbols(0,0,circles=17.5,inches=FALSE,add=TRUE,bg="${tinta}",fg=NA); text(0,0,centro,cex=1.3,font=2,col="${papel}")
text(x*1.75,y*1.75,circulo,cex=1.35,font=2,col="${tinta}")
m <- c(1.5708,-2.618,-.5236); text(34.5*cos(m),34.5*sin(m),pares[c(1,3,2)],cex=.95,col="${tinta}")`, 106, 6, 184, 182),
      t('Passeio de barco dá dinheiro, mas não protege nada. Mutirão protege, mas ninguém paga. A escola faz as três coisas, e é nela que vamos crescer.', 12, 72, 86, 17, tinta, { entrelinha: 1.5 }), chip('3 anos', 12, 126, 30, papel, tinta, 14, 'Hanken Grotesk'), chip('1 foco', 40, 126, 30, tinta, agua, 14, 'Hanken Grotesk'), ...pe('2'),
    ],
    [
      caixa(tinta, 0, 0, 146, 210), caixa(cartao, 146, 0, 151, 210), t('Sim', 10, 6, 130, 168, agua, { peso: 500, entrelinha: 1.05, espacamento: -0.06 }), t('Não', 156, 6, 130, 168, tinta, { peso: 500, entrelinha: 1.05, espacamento: -0.06 }),
      ...['Abrir quatro escolas em cidades com mangue', 'Formar instrutores da própria vila', 'Cobrar menos de quem mora perto'].flatMap((v, i) => [fio('#2b5054', 12, 72 + i * 37, 122), icone(ICONES.certo, 12, 78 + i * 37, 10, agua, 1.8), t(v, 28, 77 + i * 37, 104, 25, papel, { peso: 500, entrelinha: 1.2, espacamento: -0.025 })]),
      ...['Passeio para grupo grande', 'Loja de equipamento', 'Franquia antes de 2029'].flatMap((v, i) => [fio(tinta, 158, 72 + i * 37, 127), icone('M6 6l12 12M18 6L6 18', 158, 78 + i * 37, 10, tinta, 1.8), t(v, 174, 77 + i * 37, 110, 25, tinta, { peso: 500, entrelinha: 1.2, espacamento: -0.025 })]), t('3', 255, 195, 30, 12.5, tinta, { alinhamento: 'right', peso: 600 }), t('Rede Mangue', 12, 195, 60, 12.5, papel, { peso: 600 }),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Um ano para cada coisa', 10.5, 11, 280, 84, tinta, T),
      R(`escolas <- c(2,2,3,4,4,5,6)
alunos <- c(180,240,420,640,820,1100,1500)
quando <- c("hoje","jun 26","dez 26","jun 27","dez 27","jun 28","dez 28")
# desenho
par(bg="${papel}",mar=c(2.4,0,0,0),xaxs="i",yaxs="i")
n <- length(alunos); m <- max(alunos); s <- seq(1,n,length.out=400); y <- spline(1:n,alunos,xout=s)$y
plot.new(); plot.window(c(.95,n+.05),c(0,m*1.25)); f <- c("${cartao}","${agua}","${tinta}"); q <- c(1,3,5,n)
for(i in 1:3){ k <- s>=q[i]&s<=q[i+1]; polygon(c(s[k],rev(s[k])),c(y[k],rep(0,sum(k))),col=f[i],border=NA) }
text(q[1:3]+.1,m*.055,c("2026: arrumar a casa","2027: ensinar quem ensina","2028: abrir e medir"),adj=c(0,.5),cex=1.3,font=2,col=c("${tinta}","${tinta}","${papel}"))
points(1:n,alunos,pch=21,cex=2,lwd=3,bg="${papel}",col="${tinta}"); text(1:n-c(-.12,rep(.14,n-2),.2),alunos+m*.085,format(alunos,big.mark=".",decimal.mark=",",trim=TRUE),cex=1.5,font=2,col="${tinta}")
mtext(quando,1,line=.8,at=1:n,cex=1.05,adj=c(0,rep(.5,n-2),1),col="${cinza}")`, 12, 50, 264, 122), t('Alunos por ano. De 2 para 6 escolas até dezembro de 2028.', 12, 177, 150, 14, cinza), ...pe('4'),
    ],
  ],
});
