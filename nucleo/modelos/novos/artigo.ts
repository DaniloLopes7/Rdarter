import { R, caixa, fio, letrado, novo, tabela } from './base';

const papel = '#ffffff', tinta = '#17191c', destaque = '#a3182d', cartao = '#f3f1ed', cinza = '#676b72';
const s = letrado('Source Serif 4'), t = letrado('Source Sans 3');
const S = { peso: 400, entrelinha: 1.05, espacamento: -0.03 };
const corpo = { entrelinha: 1.5 };
const alto = (n: string) => [t('Cadernos de Ecologia Urbana, 8(2)', 14, 10, 100, 13, cinza), t(n, 166, 10, 30, 13, cinza, { alinhamento: 'right' }), fio(tinta, 14, 17, 182, 0.5)];

export const artigo = novo({
  chave: 'artigo',
  nome: 'Artigo com dados',
  descricao: 'Duas colunas, sóbrio, com regressão',
  grupo: 'Básicos',
  para: 'escrever um artigo curto com gráfico, tabela e referências',
  cores: { papel, tinta, destaque, cartao },
  paginas: ['Título, resumo e introdução', 'Método e gráfico de regressão', 'Tabela, discussão e referências'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...alto('41'), t('Artigo', 14, 23, 60, 15, destaque, { peso: 600 }), s('Cada árvore a mais tira 0,13 °C da calçada', 13.2, 30, 178, 66, tinta, S),
      t('Autora Fictícia¹ e Autor Fictício²', 14, 82, 120, 17, tinta, { peso: 600 }), t('¹ Universidade Fictícia. ² Instituto Fictício. contato@exemplo.com', 14, 90, 150, 14, cinza),
      caixa(cartao, 14, 101, 182, 62), t('Resumo', 21, 106, 60, 15, destaque, { peso: 600 }), s('Medimos a temperatura da calçada em 44 quadras de uma cidade média, às 14h, durante o verão. Quadras com mais árvores são mais frescas: 0,13 °C a menos por árvore, até perto de 40 árvores. O efeito não depende da largura da rua nem da altura dos prédios.', 21, 114, 168, 18, tinta, { peso: 400, entrelinha: 1.45 }), t('Palavras-chave: arborização, calor urbano, calçada', 21, 153, 150, 14, cinza),
      s('Introdução', 13.6, 172, 86, 28, tinta, S), t('A calçada guarda calor. Às duas da tarde, o piso de concreto pode passar de 50 °C, e quem anda a pé sente isso antes de qualquer termômetro oficial.\n\nPlantar árvores é a resposta mais citada. Falta saber quanto cada uma ajuda e a partir de quantas o ganho para de crescer.', 14, 185, 87, 17, tinta, corpo),
      t('Estudos anteriores compararam bairros inteiros. Assim, a sombra se mistura com a renda, o tipo de piso e o trânsito. Aqui, comparamos quadras vizinhas, com a mesma rua e o mesmo asfalto.\n\nTestamos duas hipóteses: a temperatura cai com o número de árvores; e a queda é menor em ruas largas.', 109, 172.8, 87, 17, tinta, corpo),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('42'), s('Método', 13.6, 23, 86, 28, tinta, S), t('Sorteamos 44 quadras. Em cada uma, contamos as árvores com mais de três metros e medimos o piso em dez pontos, com termômetro infravermelho, entre 13h30 e 14h30.', 14, 36, 87, 17, tinta, corpo), t('A análise é uma regressão linear da temperatura pelo número de árvores, com a largura da rua como segunda variável. As contas foram feitas em R.', 109, 24, 87, 17, tinta, corpo),
      fio(tinta, 14, 77, 182, 0.5), s('A queda é constante', 13.4, 80, 180, 40, tinta, S),
      R(`arvores <- c(2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41)
calcada <- c(46.1,45.2,46.4,45.0,45.9,44.6,45.4,45.6,44.1,45.2,44.0,44.9,45.3,43.6,44.4,44.8,43.5,44.1,42.9,44.3,43.4,42.8,43.9,42.5,43.2,43.5,42.1,43.0,41.9,42.8,42.2,41.4,42.5,41.8,41.2,42.1,40.9,41.6,40.7,41.3)
# desenho
par(bg="${papel}",mar=c(3.6,3.2,.6,.4),xaxs="i",yaxs="i")
m <- lm(calcada~arvores); x <- seq(0,max(arvores)*1.03,length.out=200); p <- predict(m,data.frame(arvores=x),interval="confidence"); q <- predict(m,data.frame(arvores=x),interval="prediction"); f <- function(v,d=1) format(round(v,d),nsmall=d,decimal.mark=",")
plot.new(); plot.window(c(0,max(x)),range(q)+c(-.2,.3)); g <- pretty(calcada,5); abline(h=g,col="#e6e4df"); polygon(c(x,rev(x)),c(q[,3],rev(q[,2])),col="#f7eeee",border=NA); polygon(c(x,rev(x)),c(p[,3],rev(p[,2])),col="#e8c5ca",border=NA)
lines(x,p[,1],lwd=3.5,col="${destaque}"); points(arvores,calcada,pch=21,cex=1.5,lwd=1.6,bg="${papel}",col="${tinta}"); mtext(g,2,line=.5,at=g,las=1,cex=1.05,col="${cinza}"); h <- pretty(x,6); h <- h[h<=max(x)]; mtext(h,1,line=.6,at=h,cex=1.05,col="${cinza}"); mtext("árvores na quadra",1,line=2.2,cex=1.05,col="${cinza}")
text(max(x)*.985,max(q)-.1,paste0("y = ",f(coef(m)[1])," − ",f(abs(coef(m)[2]),2),"x"),adj=c(1,.5),cex=1.7,family="serif",col="${tinta}"); text(max(x)*.985,max(q)-.65,paste0("R² = ",f(summary(m)$r.squared,2),",  n = ",length(arvores)),adj=c(1,.5),cex=1.3,family="serif",col="${cinza}")`, 14, 98, 182, 145),
      t('Figura 1. Temperatura da calçada, em °C, e número de árvores. Faixa escura: margem da reta. Faixa clara: onde cai a maioria das quadras. Dados fictícios.', 14, 246, 150, 15, cinza, { entrelinha: 1.45 }),
      fio('#d9d6d0', 14, 264, 182), t('As quadras com mais de 41 árvores ficaram fora do gráfico: são só quatro e todas têm praça.', 14, 268, 150, 15, tinta),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('43'), t('Tabela 1. Resultado da regressão', 14, 23, 150, 15, destaque, { peso: 600 }), tabela([['Variável', 'Efeito', 'Erro padrão', 't', 'p'], ['Árvores', '−0,13', '0,01', '−13,0', '< 0,001'], ['Largura', '0,02', '0,03', '0,7', '0,49'], ['Altura', '−0,01', '0,02', '−0,5', '0,62']], 14, 31, 182, tinta, 17, 'Source Sans 3'),
      fio(tinta, 14, 74, 182, 0.5), s('Discussão', 13.6, 79, 86, 28, tinta, S), t('Dez árvores a mais em uma quadra tiram 1,3 °C do piso. É a diferença entre as 11h e as 14h no mesmo lugar.\n\nA segunda hipótese não se confirmou: ruas largas esfriam tanto quanto as estreitas. O que conta é a sombra na calçada, e não na pista.', 14, 92, 87, 17, tinta, corpo),
      t('O estudo tem dois limites. Medimos só o verão, e só o piso: a sensação de quem anda também depende do vento e da umidade.\n\nPara a prefeitura, o recado é prático. Vale mais levar toda quadra a 15 árvores do que levar poucas a 40.', 109, 79.8, 87, 17, tinta, corpo),
      caixa(destaque, 14, 158, 182, 46), s('15 árvores por quadra já tiram 2 °C da calçada.', 22, 164, 160, 46, papel, S),
      s('Referências', 13.6, 214, 86, 28, tinta, S), t('Autora fictícia, A. (2021). Sombra e calor em cidades médias. Revista Fictícia, 5(1), 12–30.\n\nAutor fictício, B., e Autora fictícia, C. (2023). Como medir a temperatura do piso. Editora Fictícia.', 14, 227, 87, 15, tinta, corpo), t('Autora fictícia, D. (2024). Árvores de rua: guia de plantio. Prefeitura Fictícia.\n\nAutor fictício, E. (2025). Regressão para quem não é estatístico. Cadernos Fictícios, 3(4), 88–97.', 109, 227, 87, 15, tinta, corpo),
      fio('#d9d6d0', 14, 268, 182), t('Recebido em 4 de março de 2026. Aceito em 2 de junho de 2026.', 14, 272, 150, 14, cinza),
    ],
  ],
});
