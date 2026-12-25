import { R, TITULO, caixa, fio, foto, letrado, novo, topo } from './base';

const papel = '#ffeaf1', tinta = '#4a0d24', rosa = '#ff5c8d', cartao = '#ffcfdd', cinza = '#8c4a62';
const t = letrado('DM Sans');
const T = { ...TITULO, espacamento: -0.055 };
const alto = (n: string, cor = tinta) => topo(t, ['Casa Coral', 'Cultura da equipe', '2026', n], cor, cor);

export const cultura = novo({
  chave: 'cultura',
  nome: 'Cultura da equipe',
  descricao: 'Pesquisa interna, falas e combinados',
  grupo: 'Artísticos',
  para: 'mostrar como é trabalhar na empresa e o que a equipe pensa',
  cores: { papel, tinta, destaque: rosa, cartao },
  paginas: ['Capa com formas macias', 'Pesquisa interna em pétalas', 'O que a equipe disse', 'Combinados da casa'],
  folhas: () => [
    [foto('formas-rosa', 0, 0, 210, 297, 'Formas cor-de-rosa macias e arredondadas', 0), ...alto('1'), t('Como é\ntrabalhar\naqui', 7, 160, 200, 172, tinta, { ...T, entrelinha: 0.94 }), t('86 pessoas, uma cozinha e nenhuma reunião às sextas.', 112, 262, 88, 24.5, tinta, { peso: 500, alinhamento: 'right', entrelinha: 1.25, espacamento: -0.02 })],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Oito notas', 8.5, 22, 196, 132, tinta, T),
      R(`nota <- c(9.1,8.4,6.2,7.8,8.9,5.4,7.1,8.2)
tema <- c("Colegas","Chefia","Salário","Horário","Respeito","Barulho","Crescer","Benefícios")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(-14.6,14.6),c(-13.6,13.6)); n <- length(nota); s <- seq(0,1,length.out=80)
for(k in c(2.5,5,7.5,10)) symbols(0,0,circles=k,inches=FALSE,add=TRUE,fg="#f5b9cb",lwd=1)
o <- order(nota); cor <- colorRampPalette(c("#ffb3cc","#ff5c8d","#a31a4b","${tinta}"))(n)[rank(nota,ties.method="first")]
for(i in 1:n){ a <- pi/2-(i-1)*2*pi/n; r <- nota[i]; w <- r*.2*sin(pi*s^.72); l <- r*s; px <- c(l,rev(l)); py <- c(w,-rev(w)); polygon(px*cos(a)-py*sin(a),px*sin(a)+py*cos(a),col=cor[i],border="${papel}",lwd=3) }
for(i in 1:n){ a <- pi/2-(i-1)*2*pi/n; r <- nota[i]; escuro <- rank(nota,ties.method="first")[i]>3
  text(r*.66*cos(a),r*.66*sin(a),format(r,nsmall=1,decimal.mark=","),cex=1.7,font=2,col=if(escuro) "${papel}" else "${tinta}"); text(11.3*cos(a),10.9*sin(a),tema[i],cex=1.2,font=2,adj=c(.5-.5*cos(a)*.7,.5),col="${tinta}") }`, 10, 66, 190, 177),
      fio(tinta, 10, 250, 190), t('7,6 na média', 9.5, 254, 80, 36, tinta, { peso: 500, espacamento: -0.045, entrelinha: 1.15 }), t('Notas de 0 a 10, com resposta de 79 das 86 pessoas. Barulho é a pior nota, pelo segundo ano. Dados fictícios.', 104, 256, 94, 14.5, cinza, { entrelinha: 1.5 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel), t('Disseram\npor aqui', 8.5, 22, 196, 118, papel, T),
      ...([['“Aprendi mais no almoço do que em curso.”', 'Atendimento, 3 anos de casa', 8, 92, 112, 78, rosa, 30], ['“Falta uma sala quieta.”', 'Criação, 1 ano', 123, 92, 79, 78, cartao, 26], ['“Meu chefe pergunta e espera a resposta.”', 'Logística, 5 anos', 8, 173, 79, 116, cartao, 26], ['“Saí e voltei. Em casa ninguém me liga de noite para falar de trabalho.”', 'Finanças, 7 anos', 90, 173, 112, 72, papel, 26]] as const).flatMap(([f, q, x, y, w, h, c, z]) => [caixa(c, x, y, w, h, 34), t(f, x + 8, y + 8, w - 15, z, tinta, { peso: 500, entrelinha: 1.18, espacamento: -0.035 }), t(q, x + 8.5, y + h - 14, w - 15, 13, tinta)]),
      caixa(rosa, 90, 248, 112, 41, 34), t('4 em 5', 97.5, 252, 60, 50, tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t('indicariam a casa para uma amiga. Falas fictícias.', 98.5, 270, 90, 14, tinta),
    ],
    [
      caixa(rosa, 0, 0, 210, 297), ...alto('4'), t('Nossos\ncombinados', 7.5, 22, 200, 130, tinta, T),
      ...([['Sexta sem reunião', 'O dia é para terminar o que começou.'], ['Dúvida é bem-vinda', 'Quem pergunta cedo economiza a semana.'], ['Porta aberta às quartas', 'Uma hora por semana com a diretoria, sem pauta.'], ['Celular desligado', 'Depois das 18h, só em caso de incêndio de verdade.'], ['Erro vai para a parede', 'Contamos o que deu errado e o que mudou.']] as const).flatMap(([a, b], i) => { const y = 106 + i * 31; return [fio(tinta, 10, y, 190, 0.4), t(String(i + 1), 9.5, y + 4, 20, 50, tinta, { peso: 400, entrelinha: 1.1 }), t(a, 38, y + 4.5, 160, 32, tinta, { peso: 500, espacamento: -0.04, entrelinha: 1.15 }), t(b, 38.5, y + 17, 130, 16, tinta)]; }),
      fio(tinta, 10, 261, 190, 0.4), t('vagas@exemplo.com', 10, 272, 90, 16, tinta, { peso: 600 }), t('Venha tomar um café', 110, 272, 90, 16, tinta, { alinhamento: 'right' }),
    ],
  ],
});
