import { ICONES, R, TITULO, caixa, chip, fio, icone, letrado, novo, topo } from './base';

const papel = '#f7faf6', tinta = '#10291c', verde = '#138349', cartao = '#dff1e4', alerta = '#ff7a3d', cinza = '#587063';
const t = letrado('Work Sans');
const T = { ...TITULO, espacamento: -0.055 };
const alto = (n: string, cor = tinta) => topo(t, ['Clínica Fictícia', 'Diagnóstico de processo', '2026', n], cor, cor);

export const processo = novo({
  chave: 'processo',
  nome: 'Diagnóstico de processo',
  descricao: 'Fluxo com o tempo parado em destaque',
  grupo: 'Básicos',
  para: 'mostrar onde um processo trava e o que fazer',
  cores: { papel, tinta, destaque: verde, cartao },
  paginas: ['Capa com o tempo perdido', 'O fluxo e os gargalos', 'Causas em ordem', 'Antes, depois e quem faz'],
  folhas: () => [
    [
      caixa(verde, 0, 0, 210, 297), ...alto('1', papel), t('9 dias', 4, 18, 206, 256, papel, { peso: 500, entrelinha: 1, espacamento: -0.075 }), t('para marcar um exame que leva 20 minutos.', 9.5, 92, 180, 48, papel, { peso: 500, entrelinha: 1.12, espacamento: -0.045 }),
      R(`parado <- 99.3
# desenho
par(bg="${verde}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,40),c(25,0)); n <- 1000; feito <- round(n*(100-parado)/100); x <- (0:(n-1))%%40+.5; y <- (0:(n-1))%/%40+.5; points(x,y,pch=19,cex=1.35,col=c(rep("${tinta}",feito),rep("#7fd3a5",n-feito)))`, 8, 138, 194, 122),
      t('Cada ponto é um milésimo do tempo. Só os escuros são trabalho; o resto é espera. Dados fictícios.', 10, 268, 130, 15.5, papel),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Onde trava', 8, 20, 200, 134, tinta, T),
      R(`etapa <- c("Pedido","Convênio autoriza","Sala livre","Marcar a data","Exame","Laudo")
trabalho <- c(5,15,10,8,20,30)
espera <- c(2,96,62,38,0,14)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(etapa); plot.new(); plot.window(c(0,190),c(n,0)); m <- max(espera); trava <- espera>=.5*m; y <- 1:n-.5; w <- function(v) 4+v/m*88
for(i in 1:n){ if(i<n) segments(13,y[i]+.2,13,y[i+1]-.2,lwd=3,col=if(trava[i+1]) "${alerta}" else "#a9cdb6"); symbols(13,y[i],circles=8.5,inches=FALSE,add=TRUE,bg=if(trava[i]) "${alerta}" else "${tinta}",fg=NA); text(13,y[i],i,cex=1.6,font=2,col="${papel}")
  text(29,y[i]-.17,etapa[i],adj=c(0,.5),cex=1.45,font=2,col="${tinta}"); text(29,y[i]+.13,paste(trabalho[i],"min de trabalho"),adj=c(0,.5),cex=1.1,col="${cinza}")
  if(espera[i]>0) rect(92,y[i]-.2,92+w(espera[i]),y[i]+.2,col=if(trava[i]) "${alerta}" else "${cartao}",border=NA); text(96,y[i],if(espera[i]>0) paste(espera[i],"h") else "sem espera",adj=c(0,.5),cex=if(espera[i]>0) 1.5 else 1.1,font=if(espera[i]>0) 2 else 1,col=if(espera[i]>0) "${tinta}" else "${cinza}") }`, 10, 74, 190, 180),
      fio(tinta, 10, 262, 190), t('Barra: horas paradas antes de cada etapa.', 10, 267, 80, 14.5, cinza), t('Duas etapas guardam três quartos da espera.', 112, 267, 88, 18, tinta, { peso: 500, entrelinha: 1.35 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel), t('Por que trava', 8, 20, 200, 114, papel, T),
      R(`causa <- c("Pedido sem código","Senha vencida","Sala reservada e vazia","Telefone errado","Médico de férias","Outros")
casos <- c(86,54,41,18,9,12)
# desenho
par(bg="${tinta}",mar=c(0,0,1,0),xaxs="i",yaxs="i")
o <- order(-casos*(causa!="Outros")); casos <- casos[o]; causa <- causa[o]; n <- length(casos); a <- cumsum(casos)/sum(casos)*100; m <- max(casos); plot.new(); plot.window(c(0,n),c(-m*.3,m*1.38)); corte <- which(a>=80)[1]
rect(1:n-.95,0,1:n-.05,casos,col=ifelse(1:n<=corte,"${verde}","#2c4a3a"),border=NA); text(1:n-.88,casos-m*.07*(casos>m*.2)+m*.06*(casos<=m*.2),casos,adj=c(0,.5),cex=1.9,font=2,col="${papel}")
y <- m*1.05+(a-100)/100*m*.0+m*.28*(a/100); lines(1:n-.5,y,lwd=3,col="#bfe8cd"); points(1:n-.5,y,pch=21,cex=1.6,lwd=2.5,bg="${tinta}",col="#bfe8cd"); text(1:n-.5,y+m*.075,paste0(round(a),"%"),cex=1.15,font=2,col="#bfe8cd",xpd=NA)
r <- sapply(causa,function(v) paste(strwrap(v,11),collapse="\\n")); text(1:n-.93,-m*.04,r,adj=c(0,1),cex=1.15,col="${papel}")`, 10, 76, 190, 160),
      caixa(verde, 8, 244, 194, 45, 24), t('82%', 14.5, 245, 90, 100, papel, { peso: 500, espacamento: -0.06, entrelinha: 1.1 }), t('dos atrasos vêm de três causas. As três se resolvem sem contratar ninguém.', 92, 254, 100, 18, papel, { peso: 500, entrelinha: 1.4 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('4'), t('De 9 dias\npara 3', 8, 20, 200, 128, tinta, T),
      ...([['Código no pedido', 'O sistema não deixa enviar sem ele.', 'Recepção', 'semana 1'], ['Senha automática', 'Renova sozinha, dois dias antes de vencer.', 'Informática', 'semana 3'], ['Sala solta às 17h', 'Reserva sem nome volta para a fila.', 'Coordenação', 'semana 4']] as const).flatMap(([a, b, c, d], i) => { const y = 98 + i * 44; return [caixa(i ? cartao : verde, 8, y, 194, 41, 24), icone(ICONES.certo, 15, y + 7, 12, i ? verde : papel, 2), t(a, 35, y + 5, 104, 32, i ? tinta : papel, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), t(b, 35.5, y + 20, 100, 16.5, i ? tinta : papel), t(c, 146, y + 7, 48, 16, i ? tinta : papel, { peso: 600, alinhamento: 'right' }), t(d, 146, y + 15, 48, 15, i ? cinza : papel, { alinhamento: 'right' })]; }),
      caixa(tinta, 8, 232, 194, 57, 24), t('Medir de novo em 60 dias', 15.5, 238, 176, 44, papel, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t('Mesma conta, mesmos exames. Se não cair para 4 dias, voltamos à lista de causas.', 16, 260, 110, 16, '#bcd6c6'), chip('melhoria@exemplo.com', 140, 272, 56, tinta, '#bfe8cd', 14, 'Work Sans'),
    ],
  ],
});
