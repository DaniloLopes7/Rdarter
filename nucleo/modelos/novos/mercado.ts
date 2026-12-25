import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, topo } from './base';

const papel = '#d9f7ea', tinta = '#0d1512', menta = '#4fd6a6', cartao = '#b8ecd6', cinza = '#4c665b';
const t = letrado('Inter');
const alto = (n: string, cor = tinta) => topo(t, ['Estúdio Quadra', 'Pesquisa de mercado', 'Café em lata', n], cor, cor);

export const mercado = novo({
  chave: 'mercado',
  nome: 'Pesquisa de mercado',
  descricao: 'Menta, cubos em 3D e concorrentes',
  grupo: 'Profissionais',
  para: 'entender os concorrentes, o preço e o espaço livre',
  cores: { papel, tinta, destaque: menta, cartao },
  paginas: ['Capa com cubos em 3D', 'Posição de cada concorrente', 'Quanto as pessoas pagariam', 'Espaço livre e próximo passo'],
  folhas: () => [
    [
      caixa(menta, 0, 0, 210, 297), ...alto('1'), t('Café\nem lata', 6, 18, 204, 190, tinta, { ...TITULO, entrelinha: 0.92 }), foto('cubos-menta', 8, 118, 194, 130, 'Cubos verde-menta empilhados', 26),
      caixa(tinta, 8, 251, 126, 38, 24), t('Quem vende, por quanto, e onde ainda cabe mais um.', 15.5, 258, 108, 21, papel, { peso: 500, entrelinha: 1.3, espacamento: -0.02 }), caixa(papel, 137, 251, 65, 38, 24), t('620', 143.5, 253, 54, 58, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('pessoas ouvidas', 144.5, 275, 52, 14.5, tinta),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Quatro marcas\nno mesmo canto', 8.5, 20, 200, 96, tinta, TITULO),
      R(`marca <- c("Alfa","Brisa","Cora","Duna","Eixo","Nós")
preco <- c(6.6,8.75,8.9,5.55,14.9,10.9)
sabor <- c(4.95,6.05,4.5,6.3,8.9,8.2)
venda <- c(38,24,17,12,6,3)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(4.6,17.2),c(3.4,10.2)); n <- length(marca); mx <- 10; my <- 7; segments(4.6,my,17.2,my,col="${tinta}"); segments(mx,3.4,mx,10.2,col="${tinta}")
text(17.1,my+.2,"mais caro",adj=c(1,.5),cex=1.25,col="${cinza}"); text(4.7,my+.2,"mais barato",adj=c(0,.5),cex=1.25,col="${cinza}"); text(mx+.15,10,"mais gostoso",adj=c(0,.5),cex=1.25,col="${cinza}"); text(mx+.15,3.6,"menos gostoso",adj=c(0,.5),cex=1.25,col="${cinza}")
symbols(preco,sabor,circles=sqrt(venda)*.235,inches=FALSE,add=TRUE,fg=NA,bg=adjustcolor(c(rep("${tinta}",n-1),"#ff5b3a"),.88))
for(i in 1:n){ r <- sqrt(venda[i])*.235; dentro <- r>.75; text(preco[i],if(dentro) sabor[i]+.12 else sabor[i]+r*.55+.52,marca[i],cex=1.35,font=2,col=if(dentro) "${papel}" else "${tinta}"); text(preco[i],if(dentro) sabor[i]-.16 else sabor[i]+r*.55+.24,paste0(venda[i],"%"),cex=1.15,col=if(dentro) "${papel}" else "${tinta}") }`, 10, 80, 190, 172),
      fio(tinta, 10, 260, 190), t('Tamanho do círculo: parte das vendas. Dados fictícios.', 10, 265, 90, 14.5, cinza), t('Quem é gostoso custa caro. Quem é barato não é gostoso.', 112, 265, 88, 18, tinta, { peso: 500, entrelinha: 1.35 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel), t('Até R$ 10,\na maioria vai', 8.5, 20, 200, 112, papel, TITULO),
      R(`preco <- c(4,5,6,7,8,9,10,11,12,13,14,15,16)
compra <- c(96,94,91,86,79,71,58,41,30,21,14,9,5)
# desenho
par(bg="${tinta}",mar=c(2.6,0,0,0),xaxs="i",yaxs="i")
n <- length(preco); plot.new(); plot.window(range(preco)+c(-.5,.5),c(0,108)); x <- seq(preco[1],preco[n],length.out=300); y <- spline(preco,compra,xout=x)$y; meio <- max(preco[compra>=50])
rect(preco-.44,0,preco+.44,compra,col=ifelse(preco<=meio,"${menta}","#26352f"),border=NA); lines(x,y,lwd=4,col="${papel}"); i <- which(preco==meio); points(meio,compra[i],pch=21,cex=2.6,lwd=3.5,bg="${tinta}",col="${papel}"); text(meio+.35,compra[i]+9,paste0(compra[i],"%"),adj=c(0,.5),cex=3.2,col="${papel}")
mtext(paste0("R$",preco),1,line=.9,at=preco,cex=.95,col="#9db8ad")`, 8, 88, 194, 136), t('Pessoas que comprariam a cada preço, em %.', 10, 228, 120, 14, '#9db8ad'),
      caixa(menta, 8, 241, 95.5, 48, 24), t('R$ 8,90', 14.5, 244, 86, 62, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('é o preço que rende mais', 15.5, 270, 78, 16, tinta), caixa(papel, 106.5, 241, 95.5, 48, 24), t('2 em 3', 113, 244, 86, 62, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('trocariam de marca por sabor', 114, 270, 80, 16, tinta),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('4'), t('O lugar vazio', 8.5, 20, 200, 122, tinta, TITULO), caixa(menta, 8, 76, 194, 82, 26), t('Gostoso, por\nmenos de R$ 11', 15, 83, 180, 80, tinta, { ...TITULO, entrelinha: 1.02 }), t('Ninguém ocupa esse espaço hoje.', 16.5, 137, 110, 18, tinta), icone(ICONES.seta, 180, 136, 13, tinta),
      ...([['Receita', 'Menos açúcar que a líder e grão de uma origem só.'], ['Lata', '220 ml. Metade das pessoas deixa resto na de 350 ml.'], ['Onde', 'Padaria e academia antes de supermercado.'], ['Quando', 'Teste em seis lojas, de agosto a outubro.']] as const).flatMap(([a, b], i) => [fio(tinta, 10, 168 + i * 24, 190), t(a, 10, 173 + i * 24, 60, 32, tinta, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), t(b, 80, 175 + i * 24, 116, 17, tinta)]),
      fio(tinta, 10, 264, 190), chip('contato@exemplo.com', 10, 273, 80, papel, tinta, 15), t('Entrevistas em maio de 2026', 110, 275, 90, 15, cinza, { alinhamento: 'right' }),
    ],
  ],
});
