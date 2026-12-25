import { ICONES, R, TITULO, caixa, fio, icone, letrado, novo, topo } from './base';

const papel = '#fbf9ff', tinta = '#1c0b3a', roxo = '#7a3df0', cartao = '#ece3ff', cinza = '#6c6180';
const t = letrado('Hanken Grotesk');
const T = { ...TITULO, espacamento: -0.05 };
const alto = (n: string, cor = tinta) => topo(t, ['Papelaria Traço', 'Análise de vendas', '1º semestre de 2026', n], cor, cor);

export const analise = novo({
  chave: 'analise',
  nome: 'Análise de vendas',
  descricao: 'Roxo, com mapa de blocos por produto',
  grupo: 'Básicos',
  para: 'mostrar o que vendeu, onde e quando',
  cores: { papel, tinta, destaque: roxo, cartao },
  paginas: ['Capa com o mapa de produtos', 'Mês a mês contra o ano passado', 'Loja por loja', 'O que fazer agora'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('1'), t('O que\nvendeu', 7.5, 19, 200, 160, tinta, { ...T, entrelinha: 0.95 }),
      R(`grupo <- c("Escola","Escola","Escola","Escola","Escritório","Escritório","Escritório","Arte","Arte","Arte","Presente","Presente")
produto <- c("Caderno","Mochila","Lápis de cor","Estojo","Papel A4","Caneta","Pasta","Tinta","Pincel","Tela","Cartão","Embrulho")
venda <- c(190,128,76,46,148,84,44,92,56,42,104,70)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,194),c(150,0)); g <- unique(grupo); tot <- sapply(g,function(k) sum(venda[grupo==k])); vao <- 2.4
w <- tot/sum(tot)*(194-vao*(length(g)-1)); x <- c(0,cumsum(w+vao)); base <- c("${roxo}","${tinta}","#b594ff","#ddccff")
for(j in seq_along(g)){ i <- which(grupo==g[j]); h <- venda[i]/sum(venda[i])*(150-vao*(length(i)-1)); y <- c(0,cumsum(h+vao)); claro <- j>=3
  for(q in seq_along(i)){ cor <- if(claro) "${tinta}" else "${papel}"; rect(x[j],y[q],x[j]+w[j],y[q]+h[q],col=adjustcolor(base[j],1-.11*(q-1)),border=NA)
    text(x[j]+4,y[q]+6.5,produto[i[q]],adj=c(0,.5),cex=1.15,font=2,col=cor); if(h[q]>24) text(x[j]+3.4,y[q]+h[q]-8,venda[i[q]],adj=c(0,.5),cex=if(q==1) 3.8 else 2.2,col=cor) else text(x[j]+w[j]-4,y[q]+6.5,venda[i[q]],adj=c(1,.5),cex=1.15,col=cor) } }`, 8, 110, 194, 150),
      t('Vendas em mil reais. Cada coluna é um grupo; cada bloco, um produto.', 10, 267, 110, 15, cinza), t('R$ 1,08 milhão', 118, 265, 82, 30, roxo, { peso: 500, alinhamento: 'right', espacamento: -0.04, entrelinha: 1.15 }), t('Dados fictícios', 150, 279, 50, 13, cinza, { alinhamento: 'right' }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('2', papel), t('Fevereiro\ncarrega o ano', 8, 20, 200, 118, papel, T),
      R(`mes <- c("jan","fev","mar","abr","mai","jun")
este <- c(214,318,176,121,118,133)
passado <- c(190,262,171,124,109,116)
# desenho
par(bg="${tinta}",mar=c(2.6,0,0,0),xaxs="i",yaxs="i")
n <- length(este); m <- max(este); plot.new(); plot.window(c(0,n),c(0,m*1.12))
rect(1:n-.94,0,1:n-.06,este,col=ifelse(este==m,"${roxo}","#5a3a9a"),border=NA)
segments(1:n-.94,passado,1:n-.06,passado,lwd=4,lend=1,col="#ffd9f0"); text(1:n-.5,pmax(este,passado)+m*.045,este,cex=2,col="${papel}")
d <- round((este/passado-1)*100); text(1:n-.5,m*.05,paste0(ifelse(d>0,"+",ifelse(d<0,"−","")),abs(d),"%"),cex=1.3,font=2,col="${papel}"); mtext(mes,1,line=.9,at=1:n-.5,cex=1.2,col="#c9b8ec")`, 10, 96, 190, 142),
      fio('#4a3478', 10, 250, 190), t('Barra: 2026, em mil reais. Risco claro: 2025.', 10, 255, 84, 15, '#c9b8ec'), t('A volta às aulas vale 29% do semestre. Abril foi o único mês abaixo do ano passado.', 108, 255, 92, 17, papel, { peso: 500, entrelinha: 1.4 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'), t('Cinco lojas', 8, 20, 200, 134, tinta, T),
      R(`loja <- c("Centro","Shopping Sul","Universidade","Bairro Alto","Site")
venda <- c(318,246,201,97,218)
antes <- c(322,228,164,102,156)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
o <- order(-venda); n <- length(venda); m <- max(venda,antes); plot.new(); plot.window(c(0,190),c(n,0))
for(k in 1:n){ i <- o[k]; y <- k-1; d <- round((venda[i]/antes[i]-1)*100); segments(0,y+.01,190,y+.01,col="#d9cdf2")
  text(0,y+.27,loja[i],adj=c(0,.5),cex=1.7,font=2,col="${tinta}"); text(190,y+.27,paste0(if(d>0) "+" else "−",abs(d),"%"),adj=c(1,.5),cex=1.5,font=2,col=if(d>0) "${roxo}" else "#d0342c")
  rect(0,y+.5,venda[i]/m*160,y+.82,col=if(d>20) "${roxo}" else "#c6abff",border=NA); segments(antes[i]/m*160,y+.44,antes[i]/m*160,y+.88,lwd=3,col="${tinta}"); text(190,y+.66,venda[i],adj=c(1,.5),cex=2.2,col="${tinta}") }`, 10, 72, 190, 140),
      caixa(cartao, 8, 222, 95.5, 67, 24), t('+40%', 14, 228, 86, 78, tinta, { peso: 500, espacamento: -0.055, entrelinha: 1.1 }), t('no site, que passou o Bairro Alto e a Universidade', 15, 260, 78, 16, tinta),
      caixa(roxo, 106.5, 222, 95.5, 67, 24), t('−5%', 112.5, 228, 86, 78, papel, { peso: 500, espacamento: -0.055, entrelinha: 1.1 }), t('no Bairro Alto, depois da obra que fechou a rua por três meses', 113.5, 260, 78, 16, papel),
    ],
    [
      caixa(roxo, 0, 0, 210, 297), ...alto('4', papel), t('E agora?', 7.5, 20, 200, 160, papel, T),
      ...([['Comprar caderno em outubro', 'Faltaram 1.900 cadernos em fevereiro. O pedido precisa sair quatro meses antes.', papel, tinta], ['Juntar site e loja', 'Quem compra no site e retira na loja leva 1,6 item a mais.', tinta, papel], ['Rever o Bairro Alto', 'Medir até setembro, já sem a obra. Depois disso, decidir.', cartao, tinta]] as const).flatMap(([a, b, f, c], i) => { const y = 82 + i * 63; return [caixa(f, 8, y, 194, 60, 26), t(String(i + 1), 15, y + 6, 30, 74, c, { peso: 400, entrelinha: 1.1, espacamento: -0.05 }), t(a, 52, y + 9, 136, 32, c, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), t(b, 52.5, y + 26, 112, 17, c, { entrelinha: 1.45 }), icone(ICONES.seta, 183, y + 43, 10, c)]; }),
      t('vendas@exemplo.com', 10, 276, 90, 15, papel, { peso: 600 }), t('Próxima análise em janeiro', 110, 276, 90, 15, papel, { alinhamento: 'right' }),
    ],
  ],
});
