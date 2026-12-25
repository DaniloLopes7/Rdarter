import { R, REDONDA, TITULO, caixa, chip, fio, letrado, novo, tabela } from './base';

const t = letrado('Inter');

const papel = '#eae9e5', preto = '#121211', cartao = '#dddbd5', azul = '#2236f5', cinza = '#5c5b56', claro = '#b9b7b0';
const topo = (n: string, cor = preto, fraco = cinza) => [
  t('Panorama do atendimento', 10, 8.6, 70, 11.5, cor, { peso: 600 }), t('Ouvidoria municipal', 84, 8.6, 50, 11.5, fraco),
  t('Ano de 2025', 146, 8.6, 30, 11.5, fraco), t(n, 180, 8.6, 20, 11.5, cor, { alinhamento: 'right', peso: 600 })];
const quadro = (nome: string, d: string, x: number, y: number, cor = preto, fraco = cinza) => [
  t(nome, x, y, 82, 17, cor, { peso: 600, espacamento: -0.03, entrelinha: 1.2 }), t(d, x, y + 6.4, 80, 12, fraco)];

export const panorama = novo({
  chave: 'panorama',
  nome: 'Panorama de dados',
  descricao: 'Um ano de registros em oito gráficos',
  grupo: 'Artísticos',
  para: 'mostrar um ano de dados de atendimento, vendas ou uso',
  cores: { papel, tinta: preto, destaque: azul, cartao },
  paginas: ['Capa com 365 dias em círculo', 'Quatro gráficos: semanas, assuntos, canais e perfil', 'Hora e dia da semana, antes e depois', 'Tabela por mês e recomendações'],
  folhas: () => [
    [
      caixa(preto, 0, 0, 210, 297),
      R(`mes <- c(3.1,3.4,4,3.8,3.9,3.5,3.3,3.7,4.2,5.1,5.4,4.8)
# desenho
pico <- which.max(mes)
dias <- c(31,28,31,30,31,30,31,31,30,31,30,31)
set.seed(8)
dia <- rep(mes/dias,dias)*rep_len(c(1.18,1.12,1.06,1.08,1.02,.72,.6),365)*runif(365,.82,1.2)
m <- rep(1:12,dias)
par(bg="#121211",mar=rep(0,4))
plot.new()
plot.window(c(-1,1),c(-1,1),asp=1)
a <- pi/2-2*pi*(seq_len(365)-.5)/365
r0 <- .36
r1 <- r0+.60*(dia/max(dia))^1.25
for(g in c(.52,.68,.84)) lines(g*cos(seq(0,2*pi,length.out=300)),g*sin(seq(0,2*pi,length.out=300)),col="#2b2b29",lwd=.8)
segments(r0*cos(a),r0*sin(a),r1*cos(a),r1*sin(a),col=ifelse(m==pico,"#5b6bff","#f2f1ed"),lwd=1.9,lend=1)
points(r1*cos(a),r1*sin(a),pch=16,cex=.36,col=ifelse(m==pico,"#5b6bff","#f2f1ed"))
b <- pi/2-2*pi*(cumsum(dias)-dias/2)/365
text(.30*cos(b),.30*sin(b),c("jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"),col=ifelse(1:12==pico,"#8794ff","#a3a19a"),cex=.95)`, 5, 17, 200, 200),
      ...topo('1', '#ffffff', claro),
      t('48,2 mil', 75, 109, 60, 38, '#ffffff', { alinhamento: 'center', entrelinha: 1.05, espacamento: -0.05, peso: 500 }),
      t('pedidos no ano', 75, 120, 60, 12, claro, { alinhamento: 'center' }),
      t('365 dias\nde pedidos', 7, 221, 140, 104, '#ffffff', TITULO),
      t('Cada linha é um dia. Quanto mais longa, mais pedidos chegaram. Novembro, em azul, foi o mês mais cheio.', 146, 247, 54, 12.5, claro, { entrelinha: 1.5 }),
      chip('Dados fictícios', 146, 226, 40, '#ffffff'),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...topo('2'),
      t('O ano em\nquatro quadros', 7, 19, 160, 82, preto, TITULO),
      t('Quatro perguntas sobre a mesma base: quando, sobre o quê, por onde e quem.', 156, 23, 45, 12.5, cinza, { entrelinha: 1.5 }),
      caixa(cartao, 8, 72, 95.5, 107, 22), ...quadro('Pedidos por semana', 'do dia mais calmo ao mais cheio', 15, 78.5),
      R(`mes <- c(3.1,3.4,4,3.8,3.9,3.5,3.3,3.7,4.2,5.1,5.4,4.8)
# desenho
set.seed(5)
base <- approx(1:12,mes,n=52)$y*33
lo <- base*runif(52,.48,.72)
hi <- base*runif(52,1.1,1.5)
par(bg="#dddbd5",mar=c(1.6,1.9,.2,.2),xaxs="i")
plot.new()
plot.window(c(0,53),c(30,270))
abline(h=c(100,200),col="#c2c0b9",lwd=1)
segments(1:52,lo,1:52,hi,lwd=3.4,lend=0,col=ifelse(1:52 %in% 44:48,"#2236f5","#121211"))
mtext(c(100,200),side=2,at=c(100,200),las=1,line=.3,cex=.85,col="#5c5b56")
mtext(c("jan","abr","jul","out"),side=1,at=c(2,15,28,41),line=.4,cex=.9,col="#5c5b56")`, 13, 96, 86, 78),
      caixa(preto, 106.5, 72, 95.5, 107, 22), ...quadro('Por assunto', 'em parte do total', 113.5, 78.5, '#ffffff', claro),
      R(`parte <- c(19,17,15,12,11,10,9,7)
assunto <- c("Luz","Buracos","Lixo","Árvores","Água","Barulho","Ônibus","Outros")
# desenho
v <- parte; n <- assunto
par(bg="#121211",mar=rep(0,4))
plot.new()
plot.window(c(-1.12,1.12),c(-1.12,1.12),asp=1)
r <- sqrt(v/max(v))*.98
tom <- colorRampPalette(c("#ffffff","#4a4945"))(8)
tom[1] <- "#5b6bff"
for(i in 1:8){
  a <- pi/2-2*pi*seq((i-1)/8+.006,i/8-.006,length.out=60)
  polygon(c(r[i]*cos(a),.16*cos(rev(a))),c(r[i]*sin(a),.16*sin(rev(a))),col=tom[i],border=NA)
  b <- pi/2-2*pi*(i-.5)/8
  text(r[i]*.70*cos(b),r[i]*.70*sin(b)+.045,paste0(v[i],"%"),col=if(i<6)"#121211" else "#ffffff",font=2,cex=1)
  text(r[i]*.70*cos(b),r[i]*.70*sin(b)-.06,n[i],col=if(i<6)"#121211" else "#ffffff",cex=.72)
}`, 113, 92, 83, 83),
      caixa(cartao, 8, 182, 95.5, 107, 22), ...quadro('Por canal', 'em milhares de pedidos', 15, 188.5),
      R(`total <- c(18.4,16.9,8.1,4.8)
canal <- c("Telefone","Aplicativo","Balcão","Site")
# desenho
${REDONDA}
v <- total
par(bg="#dddbd5",mar=c(1.8,.2,.2,.2),xaxs="i",yaxs="i")
plot.new()
plot.window(c(.4,4.6),c(0,max(v)*1.12))
for(i in 1:4) redonda(i,.62,v[i],c("#2236f5","#121211","#77756e","#a9a79f")[i])
text(1:4,v+1,format(v,decimal.mark=","),font=2,cex=1.15,col="#121211")
mtext(canal,side=1,at=1:4,line=.5,cex=.95,col="#3f3e3a")`, 15, 206, 82, 78),
      caixa(cartao, 106.5, 182, 95.5, 107, 22), ...quadro('Quem pede', 'cada ponto vale 1% das pessoas', 113.5, 188.5),
      R(`parte <- c(38,27,21,14)
idade <- c("30 a 44","45 a 59","60 ou mais","até 29")
# desenho
g <- rep(1:4,parte)
par(bg="#dddbd5",mar=rep(0,4))
plot.new()
plot.window(c(.4,14.6),c(10.6,.4))
cor <- c("#2236f5","#121211","#77756e","#b3b1a9")
points((seq_along(g)-1)%%10+1,(seq_along(g)-1)%/%10+1,pch=16,cex=2.25,col=cor[g])
points(rep(11.6,4),c(1.1,3.3,5.5,7.7),pch=16,cex=1.3,col=cor)
text(12.1,c(1.1,3.3,5.5,7.7),paste0(parte,"%"),adj=0,font=2,cex=1.1,col="#121211")
text(11.4,c(1.95,4.15,6.35,8.55),idade,adj=0,cex=.88,col="#5c5b56")`, 113.5, 208, 84, 74),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...topo('3'),
      t('Quando a\ncidade liga', 7, 19, 160, 96, preto, TITULO),
      t('Segunda de manhã concentra o maior volume da semana. Depois das 20h, quase tudo é barulho ou falta de luz.', 141, 24, 60, 12.5, cinza, { entrelinha: 1.5 }),
      caixa(preto, 8, 80, 194, 91, 24), ...quadro('Hora e dia da semana', 'o tamanho do ponto mostra o volume de pedidos', 16, 87, '#ffffff', claro),
      R(`hora <- c(.18,.42,.82,1,.96,.88,.62,.58,.76,.80,.72,.66,.60,.48,.36,.30,.22,.12)
dia <- c(1,.86,.80,.78,.84,.46,.30)
# desenho
h <- 6:23
f <- outer(dia,hora)
f[6:7,13:18] <- f[6:7,13:18]+c(.18,.10)
par(bg="#121211",mar=rep(0,4))
plot.new()
plot.window(c(3.9,23.6),c(8.1,.4))
for(i in 1:7){
  segments(6,i,23,i,col="#2b2b29",lwd=1)
  points(h,rep(i,18),pch=16,cex=.35+3.3*sqrt(f[i,]),col=ifelse(f[i,]>.79,"#5b6bff",ifelse(f[i,]>.45,"#ffffff","#8d8b84")))
}
text(3.9,1:7,c("Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"),adj=0,col="#ffffff",cex=1.05)
text(seq(6,22,2),7.95,paste0(seq(6,22,2),"h"),col="#a3a19a",cex=1)`, 15, 101, 181, 66),
      ...quadro('Dias até a resposta', 'média por assunto, em 2024 e 2025', 10, 180),
      R(`assunto <- c("Árvores","Buracos","Luz","Água","Ônibus","Lixo","Barulho")
antes <- c(31,24,19,14,12,9,6)
agora <- c(22,15,8,9,10,5,4)
# desenho
n <- assunto; a <- antes; b <- agora
melhor <- n==n[which.max(a-b)]
par(bg="#eae9e5",mar=rep(0,4),xaxs="i")
plot.new()
plot.window(c(-7.5,34),c(7.7,.4))
segments(0,1:7,33,1:7,col="#d3d1ca",lwd=1)
segments(b,1:7,a,1:7,lwd=5,col="#b9b7b0")
points(a,1:7,pch=16,cex=1.9,col="#8d8b84")
points(b,1:7,pch=16,cex=2.3,col=ifelse(melhor,"#2236f5","#121211"))
text(-7.4,1:7,n,adj=0,cex=1.08,col="#121211")
text(b-1.1,1:7,b,adj=1,font=2,cex=1,col=ifelse(melhor,"#2236f5","#121211"))
text(a+1.1,1:7,a,adj=0,cex=1,col="#5c5b56")`, 10, 195, 122, 92),
      caixa(azul, 139, 180, 63, 109, 24), t('−11', 144.5, 185, 54, 108, '#ffffff', { entrelinha: 1.05, espacamento: -0.07, peso: 500 }),
      t('dias na troca de lâmpadas', 145.5, 219, 48, 17, '#ffffff', { peso: 500, espacamento: -0.02, entrelinha: 1.25 }),
      fio('#8b97ff', 145.5, 245, 50), t('A equipe passou a sair com rota pronta, definida na véspera pelos próprios pedidos.', 145.5, 249, 50, 12.5, '#ffffff', { entrelinha: 1.5 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...topo('4'),
      t('Mês\na mês', 7, 19, 120, 96, preto, TITULO),
      ...[['82%', 'resolvidos no prazo'], ['10,3', 'dias até a resposta'], ['132', 'pedidos por dia']].flatMap(([v, l], i) => {
        const x = 104 + i * 33.4;
        return [fio(preto, x, 24, 30), t(v!, x, 27.5, 32, 34, preto, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t(l!, x, 39.5, 28, 12, cinza, { entrelinha: 1.35 })];
      }),
      tabela([['Mês', 'Pedidos', 'No prazo'], ['Janeiro', '3.100', '78%'], ['Fevereiro', '3.400', '79%'], ['Março', '4.000', '80%'], ['Abril', '3.800', '82%'], ['Maio', '3.900', '81%'], ['Junho', '3.500', '84%'], ['Julho', '3.300', '86%'], ['Agosto', '3.700', '85%'], ['Setembro', '4.200', '83%'], ['Outubro', '5.100', '81%'], ['Novembro', '5.400', '80%'], ['Dezembro', '4.800', '84%']], 10, 77.5, 92, preto),
      caixa(preto, 109, 80, 93, 118, 24), ...quadro('No prazo', 'parte dos pedidos em cada mês', 116, 87, '#ffffff', claro),
      R(`parte <- c(78,79,80,82,81,84,86,85,83,81,80,84)
total <- "82%"
# desenho
v <- parte; melhor <- which.max(v)
mes <- c("janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro")
par(bg="#121211",mar=rep(0,4))
plot.new()
plot.window(c(-1.16,1.16),c(-1.16,1.16),asp=1)
for(i in 1:12){
  r <- 1.05-.066*(i-1)
  a <- seq(pi/2,pi/2-1.5*pi,length.out=200)
  lines(r*cos(a),r*sin(a),col="#2b2b29",lwd=5,lend=1)
  k <- seq_len(round(200*(v[i]-60)/30))
  lines(r*cos(a[k]),r*sin(a[k]),col=if(i==melhor)"#5b6bff" else colorRampPalette(c("#ffffff","#85837c"))(12)[i],lwd=5,lend=1)
  if(i %in% c(1,melhor,12)) text(-.05,r,paste0(mes[i],if(i==melhor) paste0(", ",v[i],"%")),adj=1,cex=.85,col=if(i==melhor)"#8794ff" else "#b9b7b0")
}
text(0,0,total,col="#ffffff",cex=1.7)`, 114, 104, 83, 87),
      ...([['01', 'Rota na véspera', 'Levar para buracos e árvores o que deu certo com as lâmpadas.', cartao, preto, cinza], ['02', 'Reforço em outubro', 'Contratar antes do trimestre mais cheio, e não durante.', cartao, preto, cinza], ['03', 'Aviso automático', 'Avisar quem pediu a cada mudança. Metade das ligações é para saber o andamento.', azul, '#ffffff', '#ffffff']] as const).flatMap(([n, nome, d, fundo, cor, fraco], i) => {
        const x = 8 + i * 65.7;
        return [caixa(fundo, x, 204, 62.6, 72, 22), t(n, x + 6, 209, 40, 44, cor, { entrelinha: 1.05, espacamento: -0.05, peso: 400 }), t(nome, x + 6.5, 237, 52, 17, cor, { peso: 600, espacamento: -0.03, entrelinha: 1.2 }), t(d, x + 6.5, 245, 50, 12.5, fraco, { entrelinha: 1.45 })];
      }),
      t('Fonte: registros da ouvidoria, de 1º de janeiro a 31 de dezembro de 2025. Dados fictícios.', 10, 282.5, 130, 11.5, cinza), t('contato@exemplo.com', 140, 282.5, 60, 11.5, cinza, { alinhamento: 'right' }),
    ],
  ],
});
