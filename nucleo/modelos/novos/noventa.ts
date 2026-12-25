import { ICONES, PILULA, R, TITULO, caixa, chip, fio, icone, letrado, novo } from './base';

const papel = '#ffffff', tinta = '#17102b', roxo = '#6a3df5', cartao = '#efeafe', cinza = '#645d7a';
const t = letrado('Inter');

export const noventa = novo({
  chave: 'noventa',
  nome: 'Plano de 90 dias',
  descricao: 'Três meses, um mapa de entregas',
  grupo: 'Básicos',
  para: 'organizar os três primeiros meses de um cargo ou projeto',
  cores: { papel, tinta, destaque: roxo, cartao },
  paginas: ['Capa com o 90 gigante', 'Mapa das entregas por semana', 'O que fazer em cada mês'],
  deitado: true,
  folhas: () => [
    [
      caixa(roxo, 0, 0, 297, 210),
      t('90', 100, 24, 192, 640, papel, { peso: 600, entrelinha: 1, espacamento: -0.09 }),
      t('Plano de\n90 dias', 11, 12, 120, 58, papel, { peso: 600, entrelinha: 1.02, espacamento: -0.05 }),
      t('Coordenação de atendimento\nMaio a julho de 2026', 12, 184, 90, 15, papel, { peso: 500, entrelinha: 1.5 }), chip('Dados fictícios', 12, 48, 40, papel),
    ],
    [
      caixa(papel, 0, 0, 297, 210),
      t('Ouvir, arrumar, soltar', 11.5, 11, 220, 74, tinta, TITULO), t('2', 265, 13, 20, 13, tinta, { alinhamento: 'right', peso: 600 }),
      R(`entrega <- c("Ouvir a equipe","Acompanhar chamados","Mapa dos problemas","Fila única","Roteiro de respostas","Treinar a equipe","Painel aberto","Passar o bastão")
inicio <- c(1,1,3,5,6,8,10,12)
fim <- c(3,5,5,8,9,10,12,13)
frente <- c(1,1,1,2,2,2,3,3)
# desenho
${PILULA}
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(entrega); plot.new(); plot.window(c(0,13),c(n+.6,-.7))
rect(c(0,4.36,8.7),-.1,c(4.3,8.64,13),n+.6,col=c("${cartao}","#f7f5ff","${cartao}"),border=NA)
text(c(.15,4.5,8.85),-.42,c("Mês 1: ouvir","Mês 2: arrumar","Mês 3: soltar"),adj=0,cex=1.3,font=2,col="${tinta}")
segments(1:12,.05,1:12,n+.6,col="#ffffff",lwd=1.5)
cor <- c("${tinta}","${roxo}","#b49dff")[frente]; letra <- c("#ffffff","#ffffff","${tinta}")[frente]
for(i in 1:n){ pilula(inicio[i]-.95,fim[i]-.05,i,.38,cor[i]); cabe <- fim[i]-inicio[i]>=2 | i<=2
  if(cabe) text(inicio[i]-.68,i,entrega[i],adj=0,cex=1.12,font=2,col=letra[i]) else text(inicio[i]-1.12,i,entrega[i],adj=1,cex=1.12,font=2,col="${tinta}") }`, 12, 42, 273, 138),
      ...Array.from({ length: 13 }, (_, i) => t(String(i + 1), 12 + i * 21, 183, 21, 12, cinza, { alinhamento: 'center' })), t('semanas', 12, 192, 60, 12, cinza),
    ],
    [
      caixa(tinta, 0, 0, 297, 210),
      ...([['Maio', 'Ouvir', ['Conversar com as 14 pessoas da equipe', 'Ler 200 chamados antigos', 'Listar os cinco maiores problemas'], '14 conversas', cartao, tinta, roxo], ['Junho', 'Arrumar', ['Juntar três filas em uma', 'Escrever 30 respostas prontas', 'Treinar em duplas, uma hora por dia'], '1 fila', roxo, papel, papel], ['Julho', 'Soltar', ['Abrir o painel para a empresa', 'Escolher quem cuida de cada parte', 'Mostrar o resultado à diretoria'], '−40%', papel, tinta, roxo]] as const).flatMap(([m, a, l, n, f, c, d], i) => {
        const x = 8 + i * 94.6;
        return [caixa(f, x, 8, 91.8, 194, 24), t(m, x + 9, 16, 40, 14, c, { peso: 600 }), t(String(i + 1), x + 60, 15, 23, 14, c, { peso: 600, alinhamento: 'right' }), t(a, x + 8, 30, 82, 76, c, TITULO),
          ...l.flatMap((v, k) => [fio(c, x + 9, 66 + k * 22, 74), icone(ICONES.certo, x + 8.5, 70 + k * 22, 7, d, 2), t(v, x + 19, 70 + k * 22, 63, 15.5, c, { entrelinha: 1.35 })]),
          t(n, x + 8.5, 166, 80, 42, d, { peso: 500, espacamento: -0.05, entrelinha: 1.1 }), t(i === 2 ? 'de espera, no fim do mês' : 'no fim do mês', x + 9, 184, 70, 13, c)];
      }),
    ],
  ],
});
