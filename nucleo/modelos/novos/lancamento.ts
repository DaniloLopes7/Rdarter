import { R, caixa, chip, fio, foto, letrado, novo } from './base';

const papel = '#f2f2f1', tinta = '#1b1b1b', cinza = '#5f5f63', cartao = '#e4e4e2';
const t = letrado('Inter');
const T = { peso: 300, entrelinha: 1, espacamento: -0.065 };
const pe = (n: string) => [t('Esfera Um', 12, 195, 60, 12.5, tinta, { peso: 600 }), t('Lançamento', 110, 195, 80, 12.5, cinza), t(n, 255, 195, 30, 12.5, tinta, { alinhamento: 'right', peso: 600 })];

export const lancamento = novo({
  chave: 'lancamento',
  nome: 'Lançamento de produto',
  descricao: 'Quase branco, com um número gigante',
  grupo: 'Artísticos',
  para: 'apresentar um produto novo, com preço e data',
  cores: { papel, tinta, destaque: cinza, cartao },
  paginas: ['Capa com a esfera branca', 'O número que importa', 'Comparação com o anterior', 'Preço e data'],
  deitado: true,
  folhas: () => [
    [foto('esfera-branca', 0, 0, 297, 210, 'Esfera branca sobre fundo branco', 0), t('Esfera Um', 8, 8, 280, 158, tinta, T), t('A caixa de som que ouve a sala antes de tocar.', 12, 164, 90, 21, tinta, { entrelinha: 1.35, espacamento: -0.02 }), ...pe('2026')],
    [caixa(papel, 0, 0, 297, 210), t('20', 0, 6, 226, 715, tinta, { peso: 300, entrelinha: 1, espacamento: -0.09 }), t('horas', 215.5, 118, 80, 82, tinta, T), t('de música com uma carga. Dá para ir de Porto Alegre a São Paulo de ônibus e ainda sobra para o banho.', 218, 148, 68, 15, cinza, { entrelinha: 1.5 }), ...pe('2')],
    [
      caixa(tinta, 0, 0, 297, 210), t('Mais por menos', 9.5, 10, 280, 96, papel, T),
      R(`medida <- c("Bateria, em horas","Peso, em gramas","Alcance, em metros","Água, em minutos","Peças trocáveis")
antes <- c(12,680,20,0,2)
agora <- c(20,410,35,30,9)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(medida); plot.new(); plot.window(c(0,273),c(n,0))
for(i in 1:n){
  segments(0,i-1+.02,273,i-1+.02,col="#3c3c3c"); text(0,i-.5,medida[i],adj=c(0,.5),cex=1.35,col="#b5b5b8")
  m <- max(antes[i],agora[i]); a <- antes[i]/m; b <- agora[i]/m; k <- 48
  x <- 88+(1:k-1)*2.5; points(x,rep(i-.62,k),pch=19,cex=.62,col=ifelse(1:k<=round(a*k),"#6d6d70","#2b2b2b")); points(x,rep(i-.34,k),pch=19,cex=.62,col=ifelse(1:k<=round(b*k),"${papel}","#2b2b2b"))
  text(236,i-.5,antes[i],adj=c(1,.5),cex=1.5,col="#6d6d70"); text(273,i-.5,agora[i],adj=c(1,.5),cex=2.9,col="${papel}")
}
segments(0,n-.02,273,n-.02,col="#3c3c3c")`, 12, 50, 273, 126), t('Cinza: modelo anterior. Branco: Esfera Um. Dados fictícios.', 12, 181, 120, 13, '#8d8d90'),
    ],
    [
      caixa(papel, 0, 0, 297, 210), foto('esfera-branca', 150, 8, 139, 178, 'Esfera branca sobre fundo branco', 26),
      t('R$ 890', 9, 10, 150, 150, tinta, T), t('ou 10 vezes de R$ 89', 12, 54, 110, 21, cinza, { espacamento: -0.02 }), fio(tinta, 12, 78, 126), t('Nas lojas em 3 de outubro', 11.5, 84, 126, 44, tinta, { peso: 300, espacamento: -0.05, entrelinha: 1.1 }),
      ...([['Cores', 'gesso, areia e grafite'], ['Na caixa', 'cabo de tecido e pano de limpeza'], ['Garantia', 'três anos, com peças à venda']] as const).flatMap(([a, b], i) => [fio(cartao, 12, 126 + i * 15, 126, 0.5), t(a, 12, 130 + i * 15, 30, 14.5, cinza), t(b, 48, 130 + i * 15, 90, 14.5, tinta)]), chip('Avise-me', 12, 176, 40, papel, tinta, 15), ...pe('4'),
    ],
  ],
});
