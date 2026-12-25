import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, topo } from './base';

const papel = '#06140f', tinta = '#eaf6ee', verde = '#5df2a5', cartao = '#0f2a20', fraco = '#9bb8aa';
const t = letrado('Hanken Grotesk');
const alto = (n: string, cor = tinta) => topo(t, ['Instituto Nascente', 'Relatório de impacto', '2025', n], cor, cor);

export const impacto = novo({
  chave: 'impacto',
  nome: 'Relatório de impacto',
  descricao: 'Verde-escuro, vidro e números grandes',
  grupo: 'Artísticos',
  para: 'mostrar o efeito de um projeto social ou ambiental',
  cores: { papel, tinta, destaque: verde, cartao },
  paginas: ['Capa de vidro canelado', 'Oito anos de resíduo evitado', 'Quem foi alcançado, em círculos', 'Compromissos e contato'],
  folhas: () => [
    [
      foto('vidro-verde', 0, 0, 210, 297, 'Vidro canelado com luz verde', 0), { ...caixa(papel, 0, 0, 210, 297), opacidade: 38 },
      ...['Instituto Nascente', 'Relatório de impacto', '2025'].map((v, i) => t(v, 10, 10 + i * 5.4, 80, 13, tinta, i ? {} : { peso: 600 })),
      t('O que\nmudou\npor aqui', 9, 106, 196, 190, tinta, { peso: 500, entrelinha: 0.95, espacamento: -0.055 }),
      t('Oito anos de coleta, água limpa e trabalho em 31 bairros.', 10, 266, 70, 15, tinta, { peso: 500 }), icone(ICONES.desce, 188, 270, 11, tinta),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('46 mil toneladas', 9, 30, 196, 104, verde, { ...TITULO, espacamento: -0.05 }),
      t('de resíduo deixaram de ir para o rio desde 2018. Só no último ano foram 11,2 mil.', 10, 62, 128, 25, tinta, { entrelinha: 1.3, espacamento: -0.02 }),
      R(`papelao <- c(.7,1.1,1.5,1.9,2.4,2.9,3.4,4.1)
plastico <- c(.5,.8,1.1,1.4,1.8,2.2,2.7,3.2)
vidro <- c(.2,.4,.6,.8,1.1,1.4,1.7,2.1)
metal <- c(.1,.2,.3,.5,.7,1,1.4,1.8)
ano <- 2018:2025
# desenho
par(bg="${papel}",mar=c(2.4,0,0,5.6),xaxs="i",yaxs="i")
M <- rbind(papelao,plastico,vidro,metal); nome <- c("Papelão","Plástico","Vidro","Metal"); k <- length(ano)
s <- seq(1,k,length.out=300); L <- apply(M,1,function(v) pmax(0,spline(1:k,v,xout=s)$y)); A <- t(apply(L,1,cumsum))
plot.new(); plot.window(c(1,k),c(0,sum(M[,k])*1.06))
cor <- c("#14493a","#1f7a5a","#37b981","#5df2a5"); base <- rep(0,300)
for(i in 1:4){ polygon(c(s,rev(s)),c(A[,i],rev(base)),col=cor[i],border=NA); lines(s,A[,i],col="${papel}",lwd=2); base <- A[,i] }
fim <- cumsum(M[,k]); meio <- fim-M[,k]/2
par(xpd=NA); text(k+.1,meio+.24,nome,adj=0,cex=1.15,font=2,col=c("#5b9c82","#5b9c82","#5bd79d","#5df2a5")); text(k+.1,meio-.34,paste(format(M[,k],nsmall=1,decimal.mark=","),"mil t"),adj=0,cex=1.05,col="#eaf6ee"); par(xpd=FALSE)
for(a in 2:k) segments(a,0,a,colSums(M)[a],col="#06140f55")
text(1:(k-1)+.03,colSums(M)[1:(k-1)]+.75,format(colSums(M)[1:(k-1)],nsmall=1,decimal.mark=","),adj=c(0,.5),cex=1.1,col="#eaf6ee")
mtext(ano[1:(k-1)],1,line=.7,at=1:(k-1),adj=0,cex=1,col="${fraco}"); mtext(ano[k],1,line=.7,at=k,adj=1,cex=1,col="#eaf6ee")`, 10, 100, 190, 134),
      ...([['31', 'bairros com coleta'], ['640', 'postos de trabalho'], ['R$ 2,8 mi', 'pagos aos catadores']] as const).flatMap(([a, b], i) => [fio('#28473a', 10 + i * 65, 246, 60), t(a, 9.5 + i * 65, 249, 60, 44, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t(b, 10 + i * 65, 264, 60, 13, fraco)]),
      t('Dados fictícios. Troque os valores no código do gráfico.', 10, 281, 120, 11.5, fraco),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'),
      t('Quem foi\nalcançado', 9, 22, 180, 122, tinta, { ...TITULO, espacamento: -0.05 }),
      R(`pessoas <- c(18.4,9.6,5.2,2.1)
grupo <- c("moradores\\ncom coleta","alunos em\\noficinas","famílias com\\nágua tratada","pessoas\\ncontratadas")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,190),c(0,144))
r <- 54*sqrt(pessoas/max(pessoas)); x <- c(55,143,137,170); y <- c(78,102,31,64)
cor <- c("#5df2a5","#1f7a5a","#eaf6ee","#14493a"); letra <- c("#06140f","#eaf6ee","#06140f","#eaf6ee")
for(k in 1:9) symbols(x[1],y[1],circles=r[1]+k*3.2,inches=FALSE,add=TRUE,fg=colorRampPalette(c("#1c5a43","#06140f"))(9)[k],lwd=1)
symbols(x,y,circles=r,inches=FALSE,add=TRUE,bg=cor,fg=NA)
text(x,y+r*.16,paste(format(pessoas,nsmall=1,trim=TRUE,decimal.mark=","),"mil"),cex=c(3.6,2.2,1.75,1.05),col=letra)
text(x,y-r*.30,grupo,cex=c(1.35,1.1,.95,.72),col=letra)`, 10, 94, 190, 144),
      caixa(cartao, 8, 250, 194, 39, 22), t('Uma em cada três casas da bacia já separa o lixo. Em 2018, era uma em cada vinte.', 16, 258, 118, 22, tinta, { entrelinha: 1.3, espacamento: -0.02 }), chip('35,3 mil pessoas', 152, 259, 46, papel, verde),
    ],
    [
      caixa(verde, 0, 0, 210, 297), ...alto('4', papel),
      t('Até 2028', 7.5, 24, 200, 176, papel, { peso: 500, entrelinha: 1, espacamento: -0.06 }),
      foto('vidro-verde', 8, 82, 78, 142, 'Vidro canelado com luz verde', 22),
      ...([['50', 'bairros atendidos, com a coleta duas vezes por semana'], ['1 mil', 'postos de trabalho com carteira assinada'], ['100%', 'das escolas da bacia com oficina permanente']] as const).flatMap(([a, b], i) => {
        const y = 82 + i * 48.5;
        return [caixa(papel, 89, y, 113, 45, 22), t(a, 96, y + 6, 100, 60, verde, { peso: 500, espacamento: -0.05, entrelinha: 1.05 }), t(b, 97, y + 26, 84, 14, tinta)];
      }),
      t('Apoie um bairro', 9, 234, 150, 62, papel, { peso: 500, espacamento: -0.05, entrelinha: 1.05 }),
      t('Com R$ 60 por mês, uma rua inteira tem coleta.', 10, 255, 70, 15, papel, { peso: 500 }),
      fio(papel, 10, 278, 190), t('contato@exemplo.com', 10, 281, 80, 12.5, papel, { peso: 600 }), t('(00) 0000-0000', 140, 281, 60, 12.5, papel, { peso: 600, alinhamento: 'right' }),
    ],
  ],
});
