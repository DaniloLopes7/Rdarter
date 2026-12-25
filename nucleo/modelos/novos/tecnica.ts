import { R, TITULO, caixa, contorno, fio, foto, letrado, novo, tabela } from './base';

const papel = '#eef1ff', tinta = '#0a0f2e', azul = '#1a34f0', cartao = '#d9dfff', claro = '#c3ccff';
const t = letrado('IBM Plex Sans'), m = letrado('IBM Plex Mono');
const alto = (nome: string, n: string, cor: string) => [m('PT-031', 10, 10, 30, 12.5, cor, { peso: 600 }), m(nome, 45, 10, 100, 12.5, cor), m(n, 170, 10, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];
const T = { ...TITULO, espacamento: -0.05 };

export const tecnica = novo({
  chave: 'tecnica',
  nome: 'Proposta técnica',
  descricao: 'Peça 3D, desenho com medidas e tolerâncias',
  grupo: 'Profissionais',
  para: 'propor um serviço de engenharia, com desenho e especificação',
  cores: { papel, tinta, destaque: azul, cartao },
  paginas: ['Capa com a peça', 'Desenho com as medidas', 'Especificação e ensaio', 'Escopo, prazo e preço'],
  folhas: () => [
    [
      foto('engrenagem-azul', 0, 0, 210, 297, 'Engrenagem azul com cubo de aço', 0), ...alto('PROPOSTA TÉCNICA', 'REV. 2', '#ffffff'), fio('#ffffff', 10, 18, 190),
      t('Engrenagem\nde 26 dentes', 9, 24, 196, 112, '#ffffff', T),
      m('Para a linha 4 da Usina Fictícia.\nRedução de ruído e troca em 40 minutos.', 10, 262, 110, 13, '#ffffff', { entrelinha: 1.6 }), m('MAIO\n2026', 160, 262, 40, 13, '#ffffff', { alinhamento: 'right', peso: 600, entrelinha: 1.6 }),
    ],
    [
      caixa(azul, 0, 0, 210, 297), ...alto('DESENHO', '2', '#ffffff'), fio('#ffffff', 10, 18, 190),
      R(`raio_externo <- 134
raio_cubo <- 53
raio_eixo <- 20.5
raio_furos <- 86
furo <- 12.5
dentes <- 26
furos <- 8
largura <- 40
# desenho
par(bg="${azul}",mar=rep(0,4),xaxs="i",yaxs="i")
b <- "#ffffff"; f <- "#8d9cff"; plot.new(); plot.window(c(-201,201),c(-304,190))
g <- function(r,...) { a <- seq(0,2*pi,length.out=300); lines(r*cos(a),r*sin(a),...) }
for(i in seq(-300,300,25)) { abline(v=i,col="#2c46ff",lwd=.6); abline(h=i,col="#2c46ff",lwd=.6) }
p <- 2*pi/dentes; R1 <- raio_externo; R0 <- R1-16
an <- as.vector(sapply(0:(dentes-1),function(i) i*p+p*c(-.27,-.17,.17,.27))); rr <- rep(c(R0,R1,R1,R0),dentes)
polygon(rr*cos(an),rr*sin(an),border=b,lwd=2,col="#ffffff12")
g(R0-10,col=b,lwd=1); g(raio_cubo,col=b,lwd=2); g(raio_eixo,col=b,lwd=2); g(raio_furos,col=f,lwd=1,lty=5)
for(i in 0:(furos-1)){ a <- i*2*pi/furos; x <- raio_furos*cos(a); y <- raio_furos*sin(a); z <- seq(0,2*pi,length.out=80); polygon(x+furo*cos(z),y+furo*sin(z),border=b,lwd=1.6,col="${azul}") }
segments(-R1-16,0,R1+16,0,col=f,lty=4); segments(0,-R1-16,0,R1+16,col=f,lty=4)
cota <- function(x0,x1,y,v){ segments(c(x0,x1),c(0,0),c(x0,x1),y+6*sign(y),col=f,lwd=.8); arrows(x0,y,x1,y,code=3,length=.09,angle=18,col=b,lwd=1.4); w <- strwidth(v,cex=1.25,family="mono")/2+5; rect((x0+x1)/2-w,y-8,(x0+x1)/2+w,y+8,col="${azul}",border=NA); text((x0+x1)/2,y,v,cex=1.25,family="mono",font=2,col=b) }
cota(-R1,R1,R1+38,paste0("Ø ",2*R1)); cota(-raio_furos,raio_furos,-R1-26,paste0("Ø ",2*raio_furos))
a <- pi/4; x <- raio_furos*cos(a); y <- raio_furos*sin(a); segments(x+furo*.7,y+furo*.7,R1+12,R1+6,col=b); text(R1+14,R1+13,paste0(furos,"x Ø",2*furo),adj=c(.5,.5),cex=1.1,family="mono",col=b)
yb <- -R1-104; e <- 1
rect(-R1,yb-largura/2,R1,yb+largura/2,border=b,lwd=2,col="#ffffff12"); rect(-raio_cubo,yb-largura*1.1,raio_cubo,yb+largura*1.1,border=b,lwd=2,col="${azul}")
segments(c(-raio_eixo,raio_eixo),yb-largura*1.1,c(-raio_eixo,raio_eixo),yb+largura*1.1,col=b,lty=2); segments(0,yb-largura*1.5,0,yb+largura*1.5,col=f,lty=4)
arrows(R1+14,yb-largura/2,R1+14,yb+largura/2,code=3,length=.08,angle=18,col=b,lwd=1.4); text(R1+20,yb,largura,adj=0,cex=1.25,font=2,family="mono",col=b)`, 5, 24, 200, 246),
      m('Medidas em milímetros. Mude as primeiras linhas do código e o desenho se refaz.', 10, 274, 130, 12, claro, { entrelinha: 1.6 }), m('ESCALA 1:2', 160, 274, 40, 12, '#ffffff', { alinhamento: 'right', peso: 600 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('ESPECIFICAÇÃO', '3', tinta), fio(tinta, 10, 18, 190),
      t('Mais silêncio,\nmenos parada', 9, 24, 196, 88, tinta, T),
      R(`rotacao <- c(600,900,1200,1500,1800,2100,2400)
atual <- c(71,74,78,82,86,89,93)
nova <- c(66,68,70,73,75,78,80)
limite <- 85
# desenho
par(bg="${papel}",mar=c(2.6,2.4,.4,0),xaxs="i",yaxs="i")
yr <- range(atual,nova,limite)+c(-5,3); plot.new(); plot.window(range(rotacao)+c(-40,75),yr)
h <- pretty(yr,5); h <- h[h>yr[1]&h<yr[2]]; abline(h=h,col="#cdd4f5"); mtext(h,2,at=h,las=1,line=.5,cex=.95,family="mono",col="#5a6290"); mtext(rotacao,1,at=rotacao,line=.8,cex=.95,family="mono",col="#5a6290")
polygon(c(rotacao,rev(rotacao)),c(atual,rev(nova)),col="${cartao}",border=NA)
abline(h=limite,lty=2,lwd=2,col="${tinta}"); text(rotacao[1]-20,limite+1.3,paste("limite:",limite,"dB"),adj=0,cex=1.1,family="mono",col="${tinta}")
lines(rotacao,atual,lwd=3,col="#8a93bd"); lines(rotacao,nova,lwd=5,col="${azul}"); points(rotacao,atual,pch=22,cex=1.7,lwd=2,bg="${papel}",col="#8a93bd"); points(rotacao,nova,pch=22,cex=1.9,lwd=3,bg="${papel}",col="${azul}")
n <- length(rotacao); text(rotacao[n]-70,atual[n]+.6,"atual",adj=1,cex=1.15,family="mono",col="#5a6290"); text(rotacao[n]+30,nova[n]-2.9,"nova",adj=1,cex=1.15,font=2,family="mono",col="${azul}")`, 10, 78, 190, 96),
      m('Ruído a um metro, em dB, por rotação por minuto. Dados fictícios.', 10, 177, 180, 12, '#5a6290'),
      tabela([['Item', 'Valor', 'Tolerância', 'Norma'], ['Material', 'Aço 8620', '', 'SAE J404'], ['Dureza do dente', '60 HRC', '± 2', 'ISO 6508'], ['Diâmetro do eixo', '41 mm', 'H7', 'ISO 286'], ['Batimento radial', '0,03 mm', 'máx.', 'ISO 1328'], ['Massa', '11,4 kg', '± 0,2', ''], ['Vida estimada', '32 mil horas', '', 'ISO 6336']], 10, 190, 190, tinta, 15.5, 'IBM Plex Sans'),
      m('RESPONSÁVEL TÉCNICO: NOME E REGISTRO', 10, 280, 150, 12, tinta, { peso: 600 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('ESCOPO', '4', papel), fio(papel, 10, 18, 190),
      t('Cinco entregas\nem dez semanas', 9, 24, 196, 88, papel, T),
      ...([['S1', 'Levantamento em campo', 'Medição da linha e da peça atual'], ['S3', 'Projeto e aprovação', 'Desenho 3D, cálculo e revisão com a manutenção'], ['S6', 'Peça piloto', 'Usinagem, têmpera e ensaio de ruído'], ['S9', 'Lote de seis peças', 'Com certificado e caixa de transporte'], ['S10', 'Montagem', 'Troca em 40 minutos, com treino da equipe']] as const).flatMap(([s, a, b], i) => { const y = 82 + i * 26; return [contorno(i === 4 ? azul : '#39406e', 10, y, 190, 22.5, 0, 1.5), ...(i === 4 ? [caixa(azul, 10, y, 190, 22.5)] : []), m(s, 16, y + 6.5, 30, 24, i === 4 ? '#ffffff' : claro, { peso: 600, entrelinha: 1.2 }), t(a, 46, y + 4.5, 140, 19, papel, { peso: 600, entrelinha: 1.3 }), t(b, 46, y + 12, 146, 14, i === 4 ? '#ffffff' : '#aab2dc', { entrelinha: 1.3 })]; }),
      caixa(papel, 0, 220, 210, 77), t('R$ 86.400', 9, 226, 130, 82, tinta, { ...T, entrelinha: 1.05 }), m('Por seis peças, com projeto e montagem.\n40% no aceite, 60% na entrega.', 10, 254, 110, 13, tinta, { entrelinha: 1.6 }), fio(tinta, 130, 272, 70), m('ACEITE: NOME E DATA', 130, 275, 70, 12, tinta), m('engenharia@exemplo.com', 10, 278, 90, 12.5, azul, { peso: 600 }),
    ],
  ],
});
