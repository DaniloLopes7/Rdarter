import { ICONES, PILULA, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, topo, valor } from './base';

const papel = '#eef3fa', tinta = '#0b0e14', azul = '#8fbaf0', cartao = '#dbe6f5', cinza = '#56606f';
const t = letrado('Inter'), numero = valor(t);
const alto = (n: string, cor = tinta) => topo(t, ['Casa Lavanda', 'Relatório de vendas', '2º semestre', n], cor, cor);

export const vendas = novo({
  chave: 'vendas',
  nome: 'Relatório de vendas',
  descricao: 'Meta, funil e desempenho por loja',
  grupo: 'Profissionais',
  para: 'mostrar a meta, o funil e o resultado de cada loja ou vendedor',
  cores: { papel, tinta, destaque: azul, cartao },
  paginas: ['Capa com a meta em porcentagem gigante', 'Funil da visita à compra', 'Lojas e meses', 'O que fazer agora'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), foto('esferas-azuis', 0, 17, 210, 195, 'Esferas azuis, brancas e pretas flutuando', 0), ...alto('2025'),
      caixa(papel, 0, 196, 210, 101, 0),
      t('89%', 3, 146, 206, 366, tinta, { peso: 500, entrelinha: 1, espacamento: -0.085 }),
      t('da meta, com\num mês de folga', 9.4, 247, 130, 46, tinta, { peso: 500, entrelinha: 1.05, espacamento: -0.045 }),
      chip('Julho a novembro', 162, 249, 40, papel, tinta), t('Relatório para as cinco lojas. Dados fictícios.', 156, 262, 44, 12, cinza, { alinhamento: 'right' }),
      fio(tinta, 10, 280, 190), t('R$ 4,45 mi vendidos de R$ 5 mi', 10, 283, 100, 12.5, tinta, { peso: 600 }), t('contato@exemplo.com', 130, 283, 70, 12.5, tinta, { alinhamento: 'right' }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('2', papel),
      t('De mil visitas,\n84 compras', 8.5, 22, 196, 108, papel, TITULO),
      R(`passo <- c("Entraram na loja","Falaram com alguém","Experimentaram","Compraram")
gente <- c(1000,460,212,84)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(gente); m <- max(gente)
plot.new(); plot.window(c(0,n),c(-m*.80,m*.62))
cor <- colorRampPalette(c("#26374f","#8fbaf0"))(n); prox <- c(gente[-1],gente[n]*.8)
for(i in 1:n){
  s <- seq(0,1,length.out=80); k <- pmin(1,pmax(0,(s-.35)/.65)); k <- k*k*(3-2*k); h <- (gente[i]+(prox[i]-gente[i])*k)/2
  for(e in 3:1){ hh <- h*(1+.10*e)+4*e; polygon(c(i-1+s,rev(i-1+s)),c(hh,-rev(hh)),col=adjustcolor(cor[i],.10),border=NA) }
  polygon(c(i-1+s,rev(i-1+s)),c(h,-rev(h)),col=cor[i],border=NA)
  segments(i-1+.04,-m*.62,i-1+.96,-m*.62,col="#3b485c")
  text(i-1+.04,-m*.675,format(gente[i],big.mark=".",decimal.mark=","),adj=0,cex=2.3,col="${papel}"); text(i-1+.04,-m*.755,passo[i],adj=0,cex=.98,col="#a9b7cb")
  if(i>1) text(i-1+.96,-m*.675,paste0(round(gente[i]/gente[i-1]*100),"%"),adj=1,cex=1.1,font=2,col="${azul}")
}`, 10, 84, 190, 146),
      caixa(azul, 8, 239, 128, 50, 22), t('Quem experimenta compra quatro em dez vezes. O gargalo está antes: mais da metade sai sem falar com ninguém.', 15, 246, 112, 19, tinta, { peso: 500, entrelinha: 1.35, espacamento: -0.02 }),
      caixa('#1a212d', 139, 239, 63, 50, 22), ...numero('R$ 212', 'por compra, na média', 146, 246, 52, papel, 44, '#a9b7cb'),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'),
      t('Loja a loja', 8.5, 22, 120, 108, tinta, TITULO), t('A loja do Centro passou da meta. A da Praia só reage no verão e puxa a média para baixo.', 140, 27, 60, 13, cinza),
      R(`loja <- c("Centro","Jardins","Estação","Norte","Praia")
vendeu <- c(1240,1010,880,780,540)
meta <- c(1150,1100,1000,900,850)
# desenho
${PILULA}
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(loja); m <- max(vendeu,meta)*1.04
plot.new(); plot.window(c(-m*.17,m*1.12),c(n+.5,.5))
for(i in 1:n){
  passou <- vendeu[i]>=meta[i]
  pilula(0,m,i,.36,"${cartao}"); pilula(0,vendeu[i],i,.36,if(passou) "${azul}" else "${tinta}")
  segments(meta[i],i-.44,meta[i],i+.44,lwd=3,col=if(passou) "${tinta}" else "#ff5b4a")
  text(-m*.17,i,loja[i],adj=0,cex=1.2,col="${tinta}"); text(m*.03,i,paste("R$",format(vendeu[i],big.mark=".",decimal.mark=","),"mil"),adj=0,cex=1.15,font=2,col=if(passou) "${tinta}" else "#ffffff")
  text(m*1.12,i,paste0(round(vendeu[i]/meta[i]*100),"%"),adj=1,cex=1.3,font=2,col="${tinta}")
}`, 10, 62, 190, 88),
      t('O traço marca a meta de cada loja.', 10, 153, 90, 12, cinza),
      caixa(tinta, 8, 164, 194, 125, 24), t('Mês a mês', 16, 172, 80, 17, papel, { peso: 600 }), t('parte da meta do mês', 130, 173, 64, 12, '#a9b7cb', { alinhamento: 'right' }),
      R(`mes <- c("jul","ago","set","out","nov")
centro <- c(98,104,110,112,115)
jardins <- c(84,88,92,95,100)
estacao <- c(80,86,88,92,94)
norte <- c(78,82,88,90,95)
praia <- c(48,52,60,72,86)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
M <- rbind(centro,jardins,estacao,norte,praia); nome <- c("Centro","Jardins","Estação","Norte","Praia")
plot.new(); plot.window(c(-1.05,5),c(5.02,-.5))
f <- colorRamp(c("#1a2536","#35557f","#8fbaf0","#eef3fa"))
for(i in 1:5) for(j in 1:5){ v <- (M[i,j]-min(M))/diff(range(M)); rect(j-.97,i-.96,j-.03,i-.04,col=rgb(f(v),maxColorValue=255),border=NA); text(j-.5,i-.5,paste0(M[i,j],"%"),cex=1.2,font=2,col=if(v>.55) "${tinta}" else "#ffffff") }
text(-1.03,1:5-.5,nome,adj=0,cex=1.15,col="#ffffff"); text(1:5-.5,-.17,mes,adj=c(.5,0),cex=1.05,col="#a9b7cb")`, 16, 184, 178, 98),
    ],
    [
      caixa(azul, 0, 0, 210, 297), ...alto('4'),
      t('Dezembro\ndecide', 7.5, 22, 196, 160, tinta, TITULO),
      ...([['Receber na porta', 'Uma pessoa por loja só para dar bom-dia e mostrar o provador.'], ['Praia com horário novo', 'Abrir às 10h e fechar às 22h até o fim de janeiro.'], ['Kit de presente', 'Três faixas de preço, prontas no balcão desde o dia 1º.']] as const).flatMap(([a, b], i) => {
        const x = 8 + i * 65.6, y = 122 + i * 22, h = 134 - i * 22;
        return [caixa(i === 2 ? tinta : i ? cartao : papel, x, y, 62.8, h, 22), t('0' + (i + 1), x + 6.5, y + 6, 40, 46, i === 2 ? azul : tinta, { peso: 400, espacamento: -0.05, entrelinha: 1.1 }), t(a, x + 7, y + 24, 50, 21, i === 2 ? papel : tinta, { peso: 600, entrelinha: 1.15, espacamento: -0.03 }), t(b, x + 7, y + 43, 50, 13, i === 2 ? papel : tinta)];
      }),
      fio(tinta, 10, 266, 190), t('Faltam R$ 550 mil', 9.5, 270, 120, 40, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), icone(ICONES.seta, 188, 270, 12, tinta),
    ],
  ],
});
