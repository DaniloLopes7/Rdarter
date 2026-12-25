import { ICONES, PILULA, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, tabela, topo, valor } from './base';

const papel = '#f4f7f5', tinta = '#0c1411', menta = '#3ecf97', cartao = '#dfe9e4', cinza = '#55625c';
const t = letrado('Inter'), numero = valor(t);
const alto = (n: string, cor = tinta, fraco = cinza) => topo(t, ['Cooperativa Horizonte', 'Relatório anual', '2025', n], cor, fraco);

export const anual = novo({
  chave: 'anual',
  nome: 'Relatório anual',
  descricao: 'Receita por área, destino do dinheiro e metas',
  grupo: 'Profissionais',
  para: 'prestar contas do ano a sócios, associados ou clientes',
  cores: { papel, tinta, destaque: menta, cartao },
  paginas: ['Capa com imagem e três números', 'Receita por área em degraus', 'De onde veio e para onde foi o dinheiro', 'Quatro metas do próximo ano'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297),
      foto('pratos-menta', 8, 8, 194, 158, 'Pilha de discos brancos e verdes em espiral', 24),
      chip('Cooperativa Horizonte', 16, 16, 60, papel, tinta), chip('2025', 170, 16, 26, tinta, menta),
      t('Relatório\nanual', 7, 171, 200, 154, tinta, TITULO),
      caixa(menta, 124, 219, 78, 32, 20), t('A receita cresceu 13% e chegou a mais 214 famílias.', 131, 225, 64, 15, tinta, { peso: 500, entrelinha: 1.35 }),
      fio(tinta, 10, 262, 190),
      ...[['R$ 18,6 mi', 'de receita'], ['2.940', 'associados'], ['64%', 'pago aos associados']].flatMap(([a, b], i) => [t(a!, 10 + i * 58, 266, 56, 25, tinta, { peso: 500, espacamento: -0.04, entrelinha: 1.2 }), t(b!, 10 + i * 58, 275.5, 56, 11.5, cinza)]),
      icone(ICONES.seta, 191, 267, 9, tinta),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('O ano em\ndegraus', 8.5, 22, 130, 108, tinta, TITULO),
      t('Cinco áreas sustentam a cooperativa. As duas maiores somam quase dois terços da receita e puxam a compra de insumos das outras.', 143, 27, 58, 13, cinza),
      caixa(tinta, 8, 90, 194, 128, 24),
      t('Receita por área', 16, 98, 90, 17, papel, { peso: 600 }), t('em milhões de reais', 150, 99, 44, 12, '#93a39b', { alinhamento: 'right' }),
      R(`receita <- c(1.2,2.3,3.1,4.8,7.2)
area <- c("Serviços","Loja","Hortaliças","Leite","Grãos")
# desenho
${PILULA}
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(receita)
plot.new(); plot.window(c(0,max(receita)*1.02),c(n+.5,.5))
cor <- colorRampPalette(c("#24463a","#3ecf97"))(n)
for(i in 1:n){
  pilula(0,receita[i],i,.42,cor[i])
  dentro <- receita[i]>max(receita)*.4
  text(if(dentro) max(receita)*.03 else receita[i]+max(receita)*.02,i,area[i],adj=0,cex=1.15,col=if(dentro) (if(i>n-2) "${tinta}" else "#ffffff") else "#ffffff")
  text(receita[i]-max(receita)*.025,i,format(receita[i],nsmall=1,decimal.mark=","),adj=1,cex=1.35,font=2,col=if(i>n-2) "${tinta}" else "#ffffff")
}`, 14, 111, 182, 101),
      ...([[menta, '+13%', 'sobre 2024, quando a receita foi de R$ 16,4 milhões', tinta], [cartao, '214', 'famílias novas, quase todas da região do Vale Seco', tinta], [cartao, '9 em 10', 'associados entregaram toda a produção à cooperativa', tinta]] as const).flatMap(([f, a, b, c], i) => { const x = 8 + i * 65.6; return [caixa(f, x, 221, 62.8, 68, 24), ...numero(a, b, x + 7, 228, 50, c, 50, i ? cinza : tinta)]; }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'),
      t('Entrou por aqui,\nsaiu por ali', 8.5, 22, 196, 92, tinta, TITULO),
      R(`entrada <- c(7.2,4.8,3.1,2.3,1.2)
origem <- c("Grãos","Leite","Hortaliças","Loja","Serviços")
saida <- c(11.9,3.7,1.9,1.1)
destino <- c("Associados","Custos","Investimento","Reserva")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
total <- sum(entrada); vao <- total*.045
plot.new(); plot.window(c(0,100),c(total+vao*4,0))
br <- function(v) format(v,nsmall=1,decimal.mark=",")
faixa <- function(x0,x1,a0,a1,b0,b1,cor){
  s <- seq(0,1,length.out=80); k <- s*s*(3-2*s); x <- x0+(x1-x0)*s
  polygon(c(x,rev(x)),c(a0+(b0-a0)*k,rev(a1+(b1-a1)*k)),col=cor,border=NA)
}
lado <- function(v) { v0 <- (4-(length(v)-1))*vao/2; y0 <- v0+cumsum(c(0,head(v,-1)))+vao*(seq_along(v)-1); cbind(y0,y0+v) }
A <- lado(entrada); B <- lado(saida); m0 <- 2*vao
ma <- m0+cumsum(c(0,entrada)); mb <- m0+cumsum(c(0,saida))
ca <- colorRampPalette(c("#3ecf97","#cfeadd"))(length(entrada)); cb <- c("#0c1411","#4b5a53","#8c9a93","#bcc7c1")
for(i in seq_along(entrada)) faixa(22,50,A[i,1],A[i,2],ma[i],ma[i+1],ca[i])
for(i in seq_along(saida)) faixa(50,77,mb[i],mb[i+1],B[i,1],B[i,2],cb[(i-1)%%4+1])
rect(49.6,m0,50.4,m0+total,col="${papel}",border=NA)
text(0,rowMeans(A),origem,adj=0,cex=1.15,col="${tinta}"); text(20.5,rowMeans(A),br(entrada),adj=1,cex=1.15,font=2,col="${tinta}")
text(79,rowMeans(B),destino,adj=0,cex=1.15,col="${tinta}"); text(100,rowMeans(B),paste0(round(saida/total*100),"%"),adj=1,cex=1.15,font=2,col="${tinta}")`, 10, 80, 190, 124),
      t('Em milhões de reais. À esquerda, de onde veio a receita. À direita, para onde ela foi.', 10, 207, 120, 12, cinza),
      tabela([['Conta', '2024', '2025', 'Variação'], ['Receita', '16,4', '18,6', '+13%'], ['Pago aos associados', '10,2', '11,9', '+17%'], ['Custos', '3,6', '3,7', '+3%'], ['Investimento', '1,6', '1,9', '+19%'], ['Reserva', '1,0', '1,1', '+10%']], 10, 219, 122, tinta),
      caixa(menta, 140, 219, 62, 68, 24), t('R$ 11,9 mi', 147, 226, 52, 34, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('foram direto para quem produz. É a maior parte desde a fundação, em 2009.', 147, 240, 48, 13, tinta), icone(ICONES.sobe, 147, 271, 9, tinta),
    ],
    [
      caixa(menta, 0, 0, 210, 297), ...alto('4', tinta, tinta),
      t('Metas\npara 2026', 7.5, 22, 196, 146, tinta, TITULO),
      ...([['R$ 21 mi', 'Receita', 'Crescer 13% outra vez, com a nova linha de queijos.'], ['3.200', 'Associados', 'Abrir a entrega para 260 famílias do litoral.'], ['68%', 'Pago a quem produz', 'Cortar frete com rotas divididas entre vizinhos.'], ['0', 'Nota atrasada', 'Pagar toda entrega em até sete dias.']] as const).flatMap(([n, a, b], i) => {
        const y = 112 + i * 33;
        return [fio(tinta, 10, y, 190, 0.4), t(n, 9.5, y + 5, 80, 62, tinta, { peso: 500, espacamento: -0.055, entrelinha: 1.05 }), t(a, 98, y + 6, 100, 18, tinta, { peso: 600 }), t(b, 98, y + 14.5, 84, 13.5, tinta)];
      }),
      caixa(tinta, 8, 247, 194, 42, 24), t('Assembleia em 14 de março', 16, 254, 130, 25, papel, { peso: 500, espacamento: -0.03 }), t('Dados fictícios. Troque os números nos gráficos e nas tabelas.', 16, 273, 110, 12, '#93a39b'), chip('contato@exemplo.com', 144, 271, 52, tinta, menta),
    ],
  ],
});
