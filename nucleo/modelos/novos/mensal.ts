import { R, caixa, disco, fio, letrado, novo, tabela } from './base';

const papel = '#e9e9e7', tinta = '#161616', vermelho = '#e5231b', cartao = '#d8d8d5', cinza = '#62625f';
const t = letrado('Inter');
const alto = (n: string, cor = tinta) => [t('Biblioteca do Porto', 10, 10, 70, 12, cor, { peso: 600 }), t('Março de 2026', 80, 10, 60, 12, cor), t(n, 170, 10, 30, 12, cor, { alinhamento: 'right', peso: 600 })];

export const mensal = novo({
  chave: 'mensal',
  nome: 'Relatório mensal',
  descricao: 'O mês em um calendário de calor',
  grupo: 'Básicos',
  para: 'resumir um mês de movimento, visitas ou atendimentos',
  cores: { papel, tinta, destaque: vermelho, cartao },
  paginas: ['Capa com o ponto vermelho', 'Calendário do mês e destaques', 'Semana, assuntos e o que vem depois'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), disco(vermelho, 34, 62, 166), ...alto('03'),
      t('Março', 5, 142, 204, 262, tinta, { peso: 600, entrelinha: 1, espacamento: -0.075 }),
      t('Relatório mensal', 10, 252, 90, 25, tinta, { peso: 500, espacamento: -0.03 }), t('Trinta e um dias de portas abertas, dia a dia, com o que lotou a sala e o que ficou na estante.', 116, 252.5, 84, 14.5, tinta),
      fio(tinta, 10, 280, 190), t('9.240 visitas', 10, 283, 60, 12.5, tinta, { peso: 600 }), t('Dados fictícios', 140, 283, 60, 12.5, tinta, { alinhamento: 'right' }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('Sábado é dia\nde fila', 8.5, 22, 190, 104, tinta, { peso: 600, entrelinha: 1, espacamento: -0.06 }),
      R(`visitas <- c(140,232,258,271,264,310,512,155,240,262,280,275,322,548,162,248,270,284,290,335,602,170,252,276,281,296,341,566,174,268,356)
primeiro_dia <- 0
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(visitas); pos <- primeiro_dia+seq_len(n)-1; x <- pos%%7+.5; y <- pos%/%7+.5; k <- max(y)+.5
plot.new(); plot.window(c(0,7),c(k,-.5))
u <- (visitas-min(visitas))/diff(range(visitas)); melhor <- which.max(visitas)
symbols(x,y,circles=.16+.31*sqrt(u),inches=FALSE,add=TRUE,fg=NA,bg=ifelse(seq_len(n)==melhor,"${vermelho}",colorRampPalette(c("#c9c9c5","#161616"))(100)[1+round(u*99)]))
text(x,y,seq_len(n),cex=1.15,font=2,col=ifelse(u>.32,"#ffffff","${tinta}"))
text(1:7-.5,-.22,c("dom","seg","ter","qua","qui","sex","sáb"),adj=c(.5,0),cex=1.05,col="${cinza}")`, 10, 82, 190, 142),
      fio(tinta, 10, 232, 190, 0.6),
      ...([['602', 'visitas em 21 de março, o recorde do mês'], ['298', 'visitas por dia, na média'], ['1.128', 'livros emprestados, 9% a mais que em fevereiro']] as const).flatMap(([a, b], i) => [t(a, 9.5 + i * 65, 236, 60, 58, i ? tinta : vermelho, { peso: 600, espacamento: -0.055, entrelinha: 1.05 }), t(b, 10 + i * 65, 256, 52, 13, tinta)]),
      t('Quanto maior e mais escuro o círculo, mais gente entrou.', 10, 283, 110, 12, cinza),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel),
      t('O que saiu\nda estante', 8.5, 22, 190, 104, papel, { peso: 600, entrelinha: 1, espacamento: -0.06 }),
      R(`emprestimos <- c(312,264,198,151,118,85)
assunto <- c("Romance","Infantil","História","Ciência","Quadrinhos","Poesia")
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(emprestimos); m <- max(emprestimos)
plot.new(); plot.window(c(0,m*1.34),c(n+.5,.5))
for(i in 1:n){
  k <- seq_len(round(emprestimos[i]/6)); points(m*.33+(k-1)*m/round(m/6),rep(i,length(k)),pch=15,cex=1.02,col=if(i==1) "${vermelho}" else "${papel}")
  text(0,i,assunto[i],adj=0,cex=1.25,col="${papel}"); text(m*.29,i,emprestimos[i],adj=1,cex=1.25,font=2,col="${papel}")
}`, 10, 84, 190, 80),
      t('Cada quadrado vale 6 empréstimos.', 10, 168, 90, 12, '#a9a9a5'),
      caixa(papel, 0, 184, 210, 113), t('Em abril', 9, 191, 90, 46, tinta, { peso: 600, espacamento: -0.05, entrelinha: 1.1 }),
      tabela([['Dia', 'O que', 'Onde', 'Vagas'], ['4', 'Hora do conto', 'Sala infantil', '30'], ['11', 'Oficina de encadernação', 'Ateliê', '12'], ['18', 'Troca de livros', 'Pátio', 'livre'], ['25', 'Leitura em voz alta', 'Auditório', '80']], 10, 210, 190, tinta, 15, 'Inter', 3),
      disco(vermelho, 186, 193, 14), t('biblioteca@exemplo.com', 10, 281, 100, 12.5, tinta, { peso: 600 }),
    ],
  ],
});
