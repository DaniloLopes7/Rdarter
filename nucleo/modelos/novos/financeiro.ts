import { ICONES, R, TITULO, caixa, chip, disco, fio, foto, icone, letrado, novo, tabela, valor } from './base';

const papel = '#f3f5fa', tinta = '#0a1433', azul = '#2f62ff', cartao = '#dfe6f7', cinza = '#56607c', claro = '#a9b7e0';
const t = letrado('Inter'), numero = valor(t);

export const financeiro = novo({
  chave: 'financeiro',
  nome: 'Relatório financeiro',
  descricao: 'Da receita ao lucro, com o caixa do ano',
  grupo: 'Profissionais',
  para: 'explicar receita, custos, lucro e caixa em uma reunião',
  cores: { papel, tinta, destaque: azul, cartao },
  paginas: ['Capa de ondas azuis', 'Da receita ao lucro, em cascata', 'Entradas e saídas do caixa', 'Demonstrativo e três avisos'],
  deitado: true,
  folhas: () => [
    [
      foto('ondas-marinho', 0, 0, 297, 210, 'Ondas azuis em camadas', 0),
      caixa(papel, 8, 8, 122, 194, 24),
      t('Vento Leste', 16, 15, 60, 12.5, tinta, { peso: 600 }), t('Reunião de sócios', 72, 15, 50, 12.5, tinta, { alinhamento: 'right' }),
      t('2025', 12.5, 28, 114, 172, azul, { ...TITULO, espacamento: -0.075 }), t('Relatório\nfinanceiro', 14.6, 98, 114, 78, tinta, TITULO),
      fio(tinta, 16, 160, 106), ...numero('R$ 8,2 mi', 'de lucro no ano', 16, 165, 60, tinta, 40, cinza), icone(ICONES.sobe, 110, 167, 11, azul),
      t('Dados fictícios', 16, 189, 60, 12, cinza),
    ],
    [
      caixa(papel, 0, 0, 297, 210),
      t('De cada R$ 10,\nsobram R$ 1,60', 11.5, 12, 190, 86, tinta, TITULO), t('Pessoal e material levam seis de cada dez reais. O imposto caiu com a mudança de regime em março.', 218, 17, 67, 13, cinza),
      R(`conta <- c("Receita","Material","Pessoal","Aluguel","Vendas","Impostos","Lucro")
valor <- c(51.2,-17.4,-14.1,-3.2,-4.6,-3.7,8.2)
# desenho
par(bg="${papel}",mar=c(2.6,0,0,0),xaxs="i",yaxs="i")
n <- length(valor); fim <- cumsum(valor[-n]); topo <- c(valor[1],head(fim,-1),valor[n]); base <- c(0,fim[-1],0)
plot.new(); plot.window(c(0,n),c(0,max(topo)*1.12))
cor <- c("${tinta}",rep("#b9c8f3",n-2),"${azul}")
for(i in 1:n){
  rect(i-.96,base[i],i-.04,topo[i],col=cor[i],border=NA)
  if(i<n) segments(i-.04,if(i==1) topo[1] else base[i],i+.04,if(i==1) topo[1] else base[i],col="${tinta}",lwd=1.5)
  text(i-.5,topo[i],sub("-","\\u2212",format(valor[i],nsmall=1,decimal.mark=",")),pos=3,offset=.5,cex=1.7,font=2,col=if(i==n) "${azul}" else "${tinta}")
}
mtext(conta,1,line=.8,at=1:n-.5,cex=1.15,col="${tinta}")`, 12, 62, 273, 126),
      t('Em milhões de reais', 12, 193, 80, 12, cinza), t('2', 265, 193, 20, 12, tinta, { alinhamento: 'right', peso: 600 }),
    ],
    [
      caixa(tinta, 0, 0, 297, 210), caixa('#131f47', 8, 8, 196, 194, 24),
      t('O caixa virou\nem abril', 15.5, 15, 180, 66, papel, TITULO),
      R(`mes <- c("jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez")
entrou <- c(3.4,3.6,3.9,4.0,4.1,4.0,4.2,4.8,4.6,4.7,4.9,5.0)
saiu <- c(3.9,4.0,4.1,3.8,3.7,3.6,3.5,3.4,3.3,3.3,3.2,3.2)
# desenho
par(bg="#131f47",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(mes); s <- cumsum(entrou-saiu); m <- max(entrou,saiu)
plot.new(); plot.window(c(0,n),c(-m*1.12,m*1.32))
rect(1:n-.86,.28,1:n-.14,entrou+.28,col="${azul}",border=NA); rect(1:n-.86,-.28,1:n-.14,-saiu-.28,col="#4a5b9c",border=NA)
text(1:n-.5,-.1,mes,adj=c(.5,0),cex=1,col="${claro}")
text(1:n-.5,entrou+.28,format(entrou,nsmall=1,decimal.mark=","),pos=3,offset=.35,cex=1,font=2,col="#ffffff"); text(1:n-.5,-saiu-.28,format(saiu,nsmall=1,decimal.mark=","),pos=3,offset=.35,cex=1,col="#c9d3f3")`, 16, 58, 180, 136),
      caixa(azul, 207, 8, 82, 95.5, 24), ...numero('R$ 8,2 mi', 'ficaram no caixa entre janeiro e dezembro', 215, 16, 68, '#ffffff', 56), icone(ICONES.volta, 215, 86, 9, '#ffffff'), disco(azul, 150, 20, 3.4), t('entrou', 155.5, 18.8, 20, 12, '#ffffff'), disco('#4a5b9c', 173, 20, 3.4), t('saiu', 178.5, 18.8, 20, 12, '#ffffff'),
      caixa(papel, 207, 106.5, 82, 95.5, 24), t('Até março, saiu mais do que entrou. A virada veio com o novo contrato de energia e o fim de duas dívidas.', 215, 115, 67, 18, tinta, { peso: 500, entrelinha: 1.4, espacamento: -0.02 }), t('3', 260, 190, 21, 12, tinta, { alinhamento: 'right', peso: 600 }),
    ],
    [
      caixa(cartao, 0, 0, 297, 210),
      t('Em detalhe', 11.5, 12, 150, 86, tinta, TITULO), chip('em milhões de reais', 12, 41, 50, tinta),
      tabela([['Conta', '2024', '2025', 'Variação'], ['Receita', '45,8', '51,2', '+12%'], ['Material', '16,3', '17,4', '+7%'], ['Pessoal', '13,2', '14,1', '+7%'], ['Aluguel e energia', '3,6', '3,2', '−11%'], ['Vendas', '4,1', '4,6', '+12%'], ['Impostos', '4,0', '3,7', '−8%'], ['Lucro', '4,6', '8,2', '+78%']], 12, 60, 150, tinta, 16.5),
      t('Contas de janeiro a dezembro, antes da revisão da auditoria.', 12, 193, 120, 12, cinza),
      ...([['Dólar', 'Um terço do material é importado. Cada 10% de alta custa R$ 580 mil.'], ['Aluguel', 'O contrato do galpão vence em junho e deve subir.'], ['Estoque', 'Sobraram 47 dias de peças. A meta é 30.']] as const).flatMap(([a, b], i) => {
        const y = 8 + i * 65.300;
        return [caixa(i === 1 ? azul : i ? papel : tinta, 176, y, 113, 62.5, 24), t(a, 184, y + 7, 80, 34, i === 2 ? tinta : '#ffffff', { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t(b, 184.5, y + 34, 78, 14.5, i === 2 ? tinta : '#ffffff'), icone(ICONES.seta, 272, y + 8, 9, i === 2 ? tinta : '#ffffff')];
      }),
    ],
  ],
});
