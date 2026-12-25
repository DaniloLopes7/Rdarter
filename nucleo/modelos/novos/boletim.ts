import { R, caixa, fio, foto, letrado, novo, tabela } from './base';

const papel = '#ffffff', tinta = '#111111', laranja = '#ff5a1f', cartao = '#f1f0ed', cinza = '#6b6b6b';
const s = letrado('Newsreader Display'), n = letrado('Newsreader'), t = letrado('Inter');
const S = { peso: 400, entrelinha: 1.02, espacamento: -0.035 };

export const boletim = novo({
  chave: 'boletim',
  nome: 'Boletim semanal',
  descricao: 'Cara de jornal, com sete dias em barras',
  grupo: 'Básicos',
  para: 'contar a semana da equipe em duas páginas',
  cores: { papel, tinta, destaque: laranja, cartao },
  paginas: ['Primeira página com a manchete e os sete dias', 'Notas curtas, tabela e agenda'],
  folhas: () => [
    [
      fio(tinta, 10, 10, 190, 0.9), t('Nº 24', 10, 13.5, 50, 13, tinta, { peso: 600 }), t('Armazém Fictício', 65, 13.5, 80, 13, tinta, { alinhamento: 'center' }), t('15 de junho de 2026', 140, 13.5, 60, 13, tinta, { alinhamento: 'right' }), fio(tinta, 10, 21, 190),
      s('A Semana', 6, 21.5, 198, 164, tinta, { peso: 400, entrelinha: 1.05, espacamento: -0.05, alinhamento: 'center' }), fio(tinta, 10, 75, 190, 0.9),
      s('Domingo entregou mais que segunda', 9.5, 80, 124, 68, tinta, S), n('Pela primeira vez, o domingo passou de 220 pedidos. A equipe da madrugada adiantou a separação e nenhum caminhão saiu depois das 7h. O melhor domingo até então tinha sido o de Páscoa, com 171.', 10, 138.5, 118, 19, tinta, { entrelinha: 1.45 }),
      foto('fachada-curva', 141, 81, 59, 92, 'Fachada curva de um prédio, em preto e branco', 0), t('O galpão novo abre em agosto.', 141, 175, 59, 12.5, cinza),
      fio(tinta, 10, 186, 190), t('Pedidos por dia', 10, 189, 100, 14, tinta, { peso: 600 }), t('Dados fictícios', 140, 189, 60, 13, cinza, { alinhamento: 'right' }),
      R(`dia <- c("segunda","terça","quarta","quinta","sexta","sábado","domingo")
pedidos <- c(182,196,191,184,206,197,228)
# desenho
par(bg="${papel}",mar=c(2.4,0,0,0),xaxs="i",yaxs="i")
n <- length(pedidos); m <- max(pedidos); plot.new(); plot.window(c(0,n),c(0,m*1.17)); rect(1:n-.96,0,1:n-.04,pedidos,col=ifelse(pedidos==m,"${laranja}","${tinta}"),border=NA)
text(1:n-.92,pedidos+m*.075,pedidos,adj=c(0,.5),cex=2,col=ifelse(pedidos==m,"${laranja}","${tinta}"),family="serif"); mtext(dia,1,line=.7,at=1:n-.96,adj=0,cex=1.05,col="${cinza}")`, 10, 198, 190, 88),
    ],
    [
      fio(tinta, 10, 10, 190, 0.9), t('A Semana', 10, 13.5, 50, 13, tinta, { peso: 600 }), t('Nº 24', 65, 13.5, 80, 13, tinta, { alinhamento: 'center' }), t('2', 140, 13.5, 60, 13, tinta, { alinhamento: 'right', peso: 600 }), fio(tinta, 10, 21, 190),
      ...([['Chegou gente', 'Lívia e Caetano começam na expedição. Os dois vieram do programa de aprendizes.'], ['Saiu do papel', 'A esteira nova está ligada. Ela separa 40 caixas por minuto, o dobro da antiga.'], ['Faltou', 'Fita larga acabou na quarta. Agora o aviso de estoque toca com dez dias de folga.']] as const).flatMap(([a, b], i) => { const x = 10 + i * 65; return [...(i ? [caixa(tinta, x - 3.5, 27, 0.3, 74)] : []), s(a, x - 0.5, 27, 62, 35, tinta, S), n(b, x, 47, 57, 18, tinta, { entrelinha: 1.45 })]; }),
      fio(tinta, 10, 107, 190, 0.9), caixa(laranja, 10, 112, 93, 92), s('“Se a caixa está pesada, o problema é a caixa.”', 15, 116, 84, 44, tinta, S), t('Placa nova na doca 3. Frase fictícia.', 16, 193, 80, 13, tinta),
      s('Placar', 108, 111, 90, 44, tinta, S), tabela([['', 'Semana', 'Meta'], ['Pedidos', '1.384', '1.300'], ['No prazo', '97%', '95%'], ['Devolvidos', '1,8%', '2%'], ['Acidentes', '0', '0'], ['Chamados', '61', '70']], 109, 128, 91, tinta, 16.5, 'Inter'),
      fio(tinta, 10, 210, 190, 0.9), s('Nesta semana', 9.5, 213, 180, 52, tinta, S),
      ...([['seg 15', 'Reunião geral às 8h30, no refeitório'], ['qua 17', 'Treino de incêndio. Ninguém precisa correr'], ['qui 18', 'Visita da escola técnica, das 14h às 16h'], ['sáb 20', 'Festa junina no pátio, com a família']] as const).flatMap(([a, b], i) => [fio(i ? '#d6d4cf' : tinta, 10, 233 + i * 13, 190), t(a, 10, 236.5 + i * 13, 30, 16, '#c23f0e', { peso: 600 }), t(b, 44, 236.5 + i * 13, 150, 16, tinta)]),
    ],
  ],
});
