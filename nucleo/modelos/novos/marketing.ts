import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, tabela, topo } from './base';

const papel = '#e6e8ea', tinta = '#101214', rosa = '#ff5fc4', cartao = '#f6f7f8', cinza = '#596067';
const t = letrado('Inter');
const alto = (n: string, cor = tinta) => topo(t, ['Marca Fictícia', 'Plano de marketing', '2026', n], cor, cor);

export const marketing = novo({
  chave: 'marketing',
  nome: 'Plano de marketing',
  descricao: 'Mosaico de fotos, metas por canal e verba',
  grupo: 'Profissionais',
  para: 'planejar campanhas, canais, metas e verba do ano',
  cores: { papel, tinta, destaque: rosa, cartao },
  paginas: ['Capa em mosaico', 'Meta de cada canal', 'Calendário de campanhas', 'Verba e regras'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297),
      foto('escada-caracol', 8, 8, 128, 122, 'Escada em caracol vista de baixo', 26), foto('torre-varandas', 139, 8, 63, 82, 'Torre com varandas redondas', 26), caixa(rosa, 139, 93, 63, 37, 26),
      t('4 campanhas\n6 canais', 147, 101, 50, 20, tinta, { peso: 600, entrelinha: 1.2, espacamento: -0.03 }),
      caixa(papel, 0, 104, 66, 28, 18), chip('Plano de 2026', 12, 114, 50, papel, tinta, 14),
      t('Plano de\nmarketing', 7, 134, 200, 160, tinta, TITULO),
      caixa(tinta, 8, 224, 94, 65, 26), t('Gente nova', 15.5, 231, 80, 44, rosa, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('Sete em cada dez vendas vêm de quem já nos conhece. O plano deste ano fala com os outros.', 16, 250, 74, 15, cartao, { entrelinha: 1.5 }),
      foto('fachada-vidro', 105, 224, 97, 65, 'Fachada curva de vidro', 26), caixa(papel, 172, 259, 34, 34, 18), icone(ICONES.seta, 180, 267, 16, tinta, 1.2),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('Seis canais,\nseis metas', 8.5, 22, 160, 100, tinta, TITULO), t('O ponto preto é onde estamos. O rosa é onde queremos chegar em dezembro.', 150, 27, 50, 13, cinza),
      caixa(cartao, 8, 86, 194, 144, 26),
      R(`canal <- c("Boca a boca","Vídeo curto","Busca","Parcerias","E-mail","Eventos")
hoje <- c(310,120,240,60,180,40)
meta <- c(400,380,300,220,210,120)
# desenho
par(bg="${cartao}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(canal); m <- max(hoje,meta)
plot.new(); plot.window(c(-m*.34,m*1.1),c(n+.55,.2))
for(g in pretty(c(0,m),4)) if(g<=m*1.05){ segments(g,.5,g,n+.5,col="#dcdfe2"); text(g,.30,g,cex=.95,col="${cinza}") }
for(i in 1:n){
  segments(hoje[i],i,meta[i],i,col="${rosa}",lwd=17,lend=0); points(meta[i],i,pch=19,cex=4.6,col="${rosa}"); points(hoje[i],i,pch=21,cex=4.4,bg="${tinta}",col="${tinta}")
  text(hoje[i],i,hoje[i],cex=.88,font=2,col="#ffffff"); text(meta[i],i,meta[i],cex=.88,font=2,col="${tinta}"); text(-m*.34,i,canal[i],adj=0,cex=1.25,col="${tinta}")
}`, 16, 93, 178, 130),
      ...([['1.630', 'clientes novos por mês até dezembro, contra 950 hoje'], ['R$ 38', 'é o máximo que pagamos para conquistar um cliente']] as const).flatMap(([a, b], i) => { const x = 8 + i * 98.5; return [caixa(i ? tinta : rosa, x, 233, 95.5, 56, 26), t(a, x + 7, 239, 84, 66, i ? cartao : tinta, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t(b, x + 8, 263, 70, 14, i ? cartao : tinta)]; }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', cartao),
      t('O ano em\nquatro ondas', 8.5, 22, 180, 108, cartao, TITULO),
      R(`campanha <- c("Volta às aulas","Aniversário da marca","Inverno em casa","Presente certo")
pico <- c(7,18,28,45.5)
largura <- c(2.5,2.4,3.8,2.5)
verba <- c(60,45,80,115)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
s <- seq(0,52,length.out=700); m <- max(verba); n <- length(campanha)
plot.new(); plot.window(c(0,52),c(-m*1.04,m*1.32))
cor <- c("#ffd3ef","#ff9fdb","#ff5fc4","#ffffff")
for(i in 1:n){ y <- verba[i]*exp(-((s-pico[i])/largura[i])^2/2); polygon(c(s,rev(s)),c(y,rep(0,length(s))),col=cor[i],border=NA)
  polygon(c(s,rev(s)),c(-y*.5,rep(0,length(s))),col=adjustcolor(cor[i],.16),border=NA)
  text(pico[i],verba[i]+m*.05,paste("R$",verba[i],"mil"),cex=1.35,font=2,col="${cartao}",adj=c(if(i==1) .35 else if(i==n) .6 else .5,0)) }
segments(0,0,52,0,col="#5a6068")
text(c(0,13,26,39)+.3,-m*.72,c("jan a mar","abr a jun","jul a set","out a dez"),adj=0,cex=1,col="#9aa1a8")
for(i in 1:n) { x <- (i-1)*13+.3; segments(x,-m*.62,x+12,-m*.62,col="#3a3f45"); text(x,-m*.84,strwrap(campanha[i],14)[1],adj=0,cex=1.1,font=2,col="${cartao}"); if(length(strwrap(campanha[i],14))>1) text(x,-m*.93,strwrap(campanha[i],14)[2],adj=0,cex=1.1,font=2,col="${cartao}") }`, 10, 84, 190, 150),
      ...([['Antes', 'Seis semanas de vídeo curto, com três pessoas que usam o produto.'], ['Durante', 'Loja, site e e-mail com a mesma frase e a mesma foto.'], ['Depois', 'Pergunta a quem comprou: como ficou sabendo?']] as const).flatMap(([a, b], i) => { const x = 8 + i * 65.6; return [caixa(i === 1 ? rosa : '#1d2125', x, 240, 62.8, 49, 24), t(a, x + 7, 246, 50, 21, i === 1 ? tinta : cartao, { peso: 600, espacamento: -0.03 }), t(b, x + 7, 258, 49, 12.5, i === 1 ? tinta : '#c4c9ce')]; }),
    ],
    [
      caixa(rosa, 0, 0, 210, 297), ...alto('4'),
      t('R$ 300 mil', 6, 20, 202, 156, tinta, TITULO), t('para o ano inteiro, 12% a mais que em 2025', 10, 64, 120, 21, tinta, { peso: 500, espacamento: -0.02 }),
      caixa(cartao, 8, 84, 194, 118, 26),
      tabela([['Onde', 'Verba', 'Parte', 'Clientes novos'], ['Vídeo curto', 'R$ 105 mil', '35%', '3.120'], ['Busca', 'R$ 66 mil', '22%', '720'], ['Parcerias', 'R$ 54 mil', '18%', '1.920'], ['Eventos', 'R$ 45 mil', '15%', '960'], ['E-mail e pesquisa', 'R$ 30 mil', '10%', '360'], ['Total', 'R$ 300 mil', '100%', '7.080']], 17, 92, 176, tinta, 17),
      t('Boca a boca não tem verba: depende do atendimento. Dados fictícios.', 17, 186, 150, 12.5, cinza),
      foto('escada-triangulo', 8, 205, 95, 84, 'Escada triangular vista de baixo', 26), caixa(tinta, 106, 205, 96, 84, 26),
      t('Três regras', 114, 212, 80, 30, cartao, { peso: 500, espacamento: -0.04 }), ...['Nada de desconto fora das quatro ondas.', 'Toda peça mostra gente usando.', 'Canal que não bate a meta por dois meses perde a verba.'].flatMap((v, i) => [fio('#3a3f45', 114, 229 + i * 18, 80), t(v, 114, 232 + i * 18, 78, 14, cartao, { entrelinha: 1.35 })]),
    ],
  ],
});
