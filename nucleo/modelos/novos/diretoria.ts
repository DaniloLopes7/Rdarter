import { R, caixa, fio, foto, letrado, novo, tabela } from './base';

const papel = '#eaeef2', tinta = '#142231', azul = '#516e8b', cartao = '#d5dee7', cinza = '#556270';
const t = letrado('IBM Plex Sans');
const T = { peso: 500, entrelinha: 1.02, espacamento: -0.045 };
const pe = (n: string, cor = cinza) => [t('Reunião de diretoria', 12, 196, 80, 12.5, cor), t('4 de junho de 2026', 110, 196, 80, 12.5, cor), t(n, 255, 196, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];

export const diretoria = novo({
  chave: 'diretoria',
  nome: 'Reunião de diretoria',
  descricao: 'Pauta, indicadores, riscos e decisões',
  grupo: 'Básicos',
  para: 'conduzir uma reunião e registrar o que foi decidido',
  cores: { papel, tinta, destaque: azul, cartao },
  paginas: ['Capa com a pauta', 'Indicadores contra a meta', 'Mapa de riscos', 'Decisões com dono e prazo'],
  deitado: true,
  folhas: () => [
    [
      caixa(papel, 0, 0, 297, 210), foto('torre-varandas', 189, 0, 108, 210, 'Torre com varandas redondas contra o céu escuro', 0),
      t('Reunião de\ndiretoria', 11, 12, 176, 108, tinta, T), t('Grupo Fictício\n4 de junho de 2026, 9h às 11h', 12, 74, 100, 16, cinza, { entrelinha: 1.5 }),
      ...([['9h', 'Indicadores do trimestre', '25 min'], ['9h25', 'Riscos abertos', '30 min'], ['9h55', 'Compra do galpão', '40 min'], ['10h35', 'Decisões e donos', '25 min']] as const).flatMap(([a, b, c], i) => { const y = 112 + i * 18; return [fio(tinta, 12, y, 165, i ? 0.25 : 0.7), t(a, 12, y + 4.5, 26, 18, azul, { peso: 600 }), t(b, 42, y + 4.5, 100, 18, tinta, { peso: 500 }), t(c, 142, y + 4.5, 35, 16, cinza, { alinhamento: 'right' })]; }),
      fio(tinta, 12, 184, 165), t('Dados fictícios', 12, 196, 80, 12.5, cinza),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Três de quatro metas batidas', 11, 11, 270, 62, tinta, T),
      R(`mes <- c("jan","fev","mar","abr","mai")
receita <- c(8.1,8.4,8.9,9.2,9.6)
margem <- c(21,22,22,24,25)
prazo <- c(91,93,92,95,96)
saida <- c(1.4,1.6,1.9,2.2,2.4)
meta <- c(9.0,23,94,1.5)
# desenho
par(bg="${papel}",mfrow=c(1,4),mar=c(3,.6,9.5,1.6),xaxs="i",yaxs="i")
L <- list(receita,margem,prazo,saida); nome <- c("Receita, em milhões","Margem, em %","Entregas no prazo, em %","Saída de pessoas, em %"); boa <- c(TRUE,TRUE,TRUE,FALSE)
f <- function(v) format(v,decimal.mark=",",trim=TRUE)
for(i in 1:4){ v <- L[[i]]; n <- length(v); lim <- range(v,meta[i]); d <- diff(lim); lim <- lim+c(-.9,.18)*d
  ok <- if(boa[i]) v[n]>=meta[i] else v[n]<=meta[i]; plot.new(); plot.window(c(0,n),lim)
  rect(1:n-.92,lim[1],1:n-.08,v,col=c(rep("#b9c7d5",n-1),if(ok) "${tinta}" else "#c2452d"),border=NA)
  segments(0,meta[i],n,meta[i],lty=2,lwd=1.6,col="${azul}"); text(0,meta[i]+d*.07,paste("meta",f(meta[i])),adj=0,cex=1.15,col="${azul}")
  mtext(nome[i],3,line=7.6,adj=0,cex=.85,col="${cinza}"); mtext(f(v[n]),3,line=2.6,adj=0,cex=3.1,font=1,col=if(ok) "${tinta}" else "#c2452d"); mtext(mes,1,line=.7,at=1:n-.5,cex=.78,col="${cinza}") }`, 12, 44, 277, 140), ...pe('2'),
    ],
    [
      caixa(tinta, 0, 0, 297, 210), t('Onde pode\ndar errado', 11, 11, 120, 74, papel, T), t('Cada número é um risco. Quanto mais alto e à direita, mais cedo falamos dele.', 12, 62, 84, 16, '#a9b8c7', { entrelinha: 1.5 }),
      R(`risco <- c("Fornecedor único","Câmbio","Saída de líderes","Multa ambiental","Ataque ao sistema")
chance <- c(4,3,4,1,2)
efeito <- c(5,3,4,4,5)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-.45,8.6),c(-.35,5.05)); cores <- colorRampPalette(c("#22364a","#3f5f7f","#8fabc7","#f0b9a6","#e2603f"))(9)
for(a in 1:5) for(b in 1:5) rect(a-.97,b-.97,a-.03,b-.03,col=cores[a+b-1],border=NA)
n <- length(risco); symbols(chance-.5,efeito-.5,circles=rep(.27,n),inches=FALSE,add=TRUE,bg="${papel}",fg=NA); text(chance-.5,efeito-.5,1:n,cex=1.45,font=2,col="${tinta}")
text(2.5,-.2,"chance de acontecer",cex=1.1,col="#a9b8c7"); text(-.25,2.5,"efeito",srt=90,cex=1.1,col="#a9b8c7")
o <- order(-(chance*efeito)); y <- seq(4.6,.9,length.out=n)
for(k in 1:n){ i <- o[k]; segments(5.45,y[k]+.42,8.6,y[k]+.42,col="#33485d"); text(5.45,y[k],i,adj=0,cex=1.5,font=2,col=if(k<=2) "#f0906f" else "${papel}"); text(5.85,y[k],risco[i],adj=0,cex=1.35,col="${papel}") }`, 104, 12, 181, 176), ...pe('3', '#a9b8c7'),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('O que foi decidido', 11, 11, 270, 62, tinta, T),
      tabela([['Decisão', 'Dono', 'Prazo', 'Votos'], ['Comprar o galpão', 'Finanças', '30 de junho', '6 a 1'], ['Segundo fornecedor de aço', 'Compras', '15 de julho', '7 a 0'], ['Rever salário dos líderes', 'Pessoas', '20 de junho', '7 a 0'], ['Adiar a filial de Goiânia', 'Expansão', 'janeiro', '5 a 2'], ['Copiar os dados todo mês', 'Tecnologia', '10 de junho', '7 a 0']], 12, 46, 273, tinta, 18.5, 'IBM Plex Sans', 3),
      caixa(cartao, 12, 147, 135, 40), t('Próxima reunião', 18, 152, 60, 14, cinza), t('6 de agosto, 9h', 17.5, 161, 125, 40, tinta, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), caixa(tinta, 150, 147, 135, 40), t('Ficou para depois', 156, 152, 60, 14, '#a9b8c7'), t('Reforma do refeitório', 155.5, 161, 125, 30, papel, { peso: 500, espacamento: -0.03, entrelinha: 1.2 }), ...pe('4'),
    ],
  ],
});
