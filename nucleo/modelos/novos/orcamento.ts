import { R, caixa, fio, letrado, novo, tabela } from './base';

const papel = '#ffffff', tinta = '#101010', cinza = '#6d6d6d', cartao = '#f0f0f0';
const t = letrado('Inter');

export const orcamento = novo({
  chave: 'orcamento',
  nome: 'Orçamento',
  descricao: 'Só letra e tabela, com o total em destaque',
  grupo: 'Básicos',
  para: 'mandar o preço de um serviço, item por item',
  cores: { papel, tinta, destaque: cinza, cartao },
  paginas: ['Total, itens e validade', 'Condições, prazos e aceite'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297),
      t('Marcenaria Fictícia', 10, 10, 70, 12.5, tinta, { peso: 600 }), t('Orçamento 208', 90, 10, 50, 12.5, tinta), t('12 de maio de 2026', 140, 10, 60, 12.5, tinta, { alinhamento: 'right' }),
      t('R$ 24.860', 7.4, 24, 202, 165, tinta, { peso: 600, entrelinha: 1, espacamento: -0.075 }),
      fio(tinta, 10, 86, 190, 1),
      t('Para', 10, 91, 40, 12.5, cinza), t('Escritório Azulejo\ncompras@exemplo.com', 58, 91, 60, 14, tinta, { peso: 500, entrelinha: 1.5 }), t('Válido até', 130, 91, 30, 12.5, cinza), t('11 de junho', 160, 91, 40, 14, tinta, { peso: 500, alinhamento: 'right' }),
      tabela([['Item', 'Quantidade', 'Preço', 'Total'], ['Mesa em freijó, 3,2 m', '1', 'R$ 7.400', 'R$ 7.400'], ['Estante de parede', '3', 'R$ 2.180', 'R$ 6.540'], ['Bancada da copa', '1', 'R$ 3.960', 'R$ 3.960'], ['Porta de correr', '2', 'R$ 1.890', 'R$ 3.780'], ['Entrega e montagem', '1', 'R$ 3.180', 'R$ 3.180'], ['Total', '', '', 'R$ 24.860']], 10, 114, 190, tinta, 14.5),
      R(`valor <- c(7400,6540,3960,3780,3180)
item <- c("Mesa","Estantes","Bancada","Portas","Entrega")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
p <- valor/sum(valor); a <- cumsum(c(0,p)); n <- length(p)
plot.new(); plot.window(c(0,1),c(0,1))
cor <- colorRampPalette(c("${tinta}","#cfcfcf"))(n)
rect(a[-(n+1)],.42,a[-1]-.004,1,col=cor,border=NA)
text(a[-(n+1)]+.012,.86,paste0(round(p*100),"%"),adj=0,cex=1.6,font=2,col=ifelse(1:n<4,"#ffffff","${tinta}"))
text(a[-(n+1)],.24,item,adj=0,cex=1.05,col="${tinta}")`, 10, 200, 190, 42),
      fio(tinta, 10, 252, 190, 1), t('Metade na assinatura,\nmetade na entrega.', 9.5, 257, 130, 34, tinta, { peso: 500, entrelinha: 1.12, espacamento: -0.04 }), t('Dados fictícios', 140, 281, 60, 12, cinza, { alinhamento: 'right' }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297),
      t('Marcenaria Fictícia', 10, 10, 70, 12.5, papel, { peso: 600 }), t('Condições', 90, 10, 50, 12.5, papel), t('2', 170, 10, 30, 12.5, papel, { alinhamento: 'right', peso: 600 }),
      t('45 dias', 5.8, 22, 204, 200, papel, { peso: 600, entrelinha: 1, espacamento: -0.075 }), t('da assinatura até a última porta no lugar', 10, 78, 150, 22, papel, { peso: 500, espacamento: -0.02 }),
      ...([['Medidas', 'Vamos ao local antes de cortar a madeira. Se algo mudar, o preço muda junto, com aviso por escrito.'], ['Material', 'Freijó maciço e compensado naval, com verniz fosco à base de água.'], ['Garantia', 'Cinco anos para a estrutura e um ano para ferragens e trilhos.'], ['Fora do preço', 'Pintura de parede, ponto de luz e retirada de móveis antigos.']] as const).flatMap(([a, b], i) => { const y = 104 + i * 27; return [fio('#4a4a4a', 10, y, 190), t(a, 10, y + 5, 60, 22, papel, { peso: 500, espacamento: -0.025 }), t(b, 82, y + 5.5, 112, 15.5, '#d2d2d2', { entrelinha: 1.5 })]; }),
      caixa(papel, 0, 218, 210, 79), t('De acordo', 9.5, 225, 100, 44, tinta, { peso: 600, espacamento: -0.05, entrelinha: 1.1 }), fio(tinta, 10, 266, 90), fio(tinta, 110, 266, 90), t('Cliente: nome, CPF ou CNPJ e data', 10, 269, 90, 12.5, cinza), t('Marcenaria: nome e data', 110, 269, 90, 12.5, cinza), t('marcenaria@exemplo.com', 10, 283, 90, 12.5, tinta, { peso: 600 }),
    ],
  ],
});
