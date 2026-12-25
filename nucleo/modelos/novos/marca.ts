import { R, caixa, contorno, disco, fio, letrado, novo } from './base';

const papel = '#0a0a0a', tinta = '#f4f4f0', ciano = '#45e0ff', cartao = '#1d1d1d', fraco = '#9c9c98';
const g = letrado('Bebas Neue'), t = letrado('Inter');
const alto = (nome: string, n: string, cor = tinta) => [t('Guia da marca', 12, 10, 60, 12.5, cor, { peso: 600 }), t(nome, 110, 10, 80, 12.5, cor), t(n, 255, 10, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];
/** A marca do exemplo: um disco com um corte. Troque pela sua. */
const simbolo = (x: number, y: number, d: number, cor: string, fundo: string) => [disco(cor, x, y, d), caixa(fundo, x + d * 0.46, y, d * 0.08, d * 0.62), disco(fundo, x + d * 0.36, y + d * 0.5, d * 0.28)];

export const marca = novo({
  chave: 'marca',
  nome: 'Guia da marca',
  descricao: 'Cores, letras e regras de uso',
  grupo: 'Artísticos',
  para: 'mostrar como usar o símbolo, as cores e as letras da marca',
  cores: { papel, tinta, destaque: ciano, cartao },
  paginas: ['Capa em letra condensada', 'Cores na proporção certa', 'Letras e tamanhos', 'O que fazer e o que não fazer'],
  deitado: true,
  folhas: () => [
    [
      caixa(papel, 0, 0, 297, 210), ...alto('Versão 1.0', '2026'),
      g('ONDA', 9, 32, 285, 670, tinta, { entrelinha: 0.86, espacamento: -0.015 }), ...simbolo(259, 172, 26, ciano, papel),
      t('Como usar o símbolo, as cores e as letras sem perguntar para ninguém.', 12, 186, 110, 15, fraco),
    ],
    [
      caixa(papel, 0, 0, 297, 210),
      R(`parte <- c(60,25,10,5)
cor <- c("#0a0a0a","#f4f4f0","#45e0ff","#ff5a36")
nome <- c("Preto noite","Papel","Ciano","Alerta")
uso <- c("fundo de quase tudo","texto e respiro","um destaque por página","só para erro")
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,297),c(0,186))
a <- cumsum(c(0,parte))/sum(parte)*297; n <- length(parte)
claro <- colSums(col2rgb(cor)*c(.299,.587,.114))>140; letra <- ifelse(claro,"#0a0a0a","#f4f4f0")
rect(a[-(n+1)],0,a[-1],186,col=cor,border=NA); segments(0,186,297,186,col="#2c2c2c"); segments(0,0,a[2],0,col="#2c2c2c")
for(i in 1:n){ largo <- a[i+1]-a[i]>40; x <- a[i]+if(largo) 12 else (a[i+1]-a[i])/2
  if(largo){ text(x,40,paste0(parte[i],"%"),adj=c(0,0),cex=if(parte[i]>40) 11 else 6.4,font=2,col=letra[i]); text(x,28,nome[i],adj=c(0,.5),cex=1.5,font=2,col=letra[i]); text(x,20,toupper(cor[i]),adj=c(0,.5),cex=1.15,family="mono",col=letra[i]); text(x,12,uso[i],adj=c(0,.5),cex=1.1,col=letra[i]) }
  else text(x,12,paste0(parte[i],"%   ",nome[i],"   ",toupper(cor[i]),"   ",uso[i]),srt=90,adj=c(0,.5),cex=1.25,font=2,col=letra[i]) }`, 0, 24, 297, 186), ...alto('Cores', '2'),
    ],
    [
      caixa(ciano, 0, 0, 297, 210), ...alto('Letras', '3', papel), g('A&', 9, 26, 142, 560, papel, { entrelinha: 0.86 }),
      fio(papel, 152, 30, 133, 0.5), t('Título', 152, 34, 40, 13, papel, { peso: 600 }), g('BEBAS NEUE', 192, 30, 100, 84, papel, { entrelinha: 1.1 }),
      fio(papel, 152, 64, 133, 0.5), t('Texto', 152, 68, 40, 13, papel, { peso: 600 }), t('Inter, normal', 192, 66, 94, 38, papel, { espacamento: -0.04, entrelinha: 1.2 }),
      fio(papel, 152, 88, 133, 0.5), t('Tamanhos', 152, 92, 40, 13, papel, { peso: 600 }), ...([['96', 96, 91], ['48', 48, 119], ['24', 24, 135], ['12', 12, 145]] as const).flatMap(([a, b, y]) => [g('Uma onda', 192, y, 95, b, papel, { entrelinha: 1.1 }), t(a, 176, y + b * 0.09, 14, 12, papel)]),
      fio(papel, 152, 158, 133, 0.5), t('Regra', 152, 162, 40, 13, papel, { peso: 600 }), t('O título é sempre o dobro do que vem embaixo. Nunca use três tamanhos na mesma caixa. Texto corrido fica em Inter, com linhas de até 75 letras.', 192, 162, 93, 15, papel, { entrelinha: 1.5 }),
    ],
    [
      caixa(papel, 0, 0, 297, 210), ...alto('Uso', '4'), g('PODE', 11, 20, 140, 150, tinta, { entrelinha: 1.05 }), g('NÃO PODE', 152, 20, 140, 150, fraco, { entrelinha: 1.05 }),
      caixa(cartao, 12, 66, 64, 62), ...simbolo(28, 76, 32, tinta, cartao), t('Fundo da paleta', 16, 119, 56, 12.5, fraco), caixa(tinta, 79, 66, 64, 62), ...simbolo(95, 76, 32, papel, tinta), t('Preto sobre papel', 83, 119, 56, 12.5, '#5c5c58'),
      caixa(ciano, 12, 131, 131, 48), ...simbolo(20, 141, 28, papel, ciano), g('ONDA', 54, 136, 90, 130, papel, { entrelinha: 1.1 }),
      contorno('#4a4a4a', 152, 66, 64, 62), ...simbolo(168, 76, 32, '#2f2f2f', papel), t('Pouco contraste', 156, 119, 56, 12.5, fraco), contorno('#4a4a4a', 219, 66, 66, 62), ...simbolo(236, 76, 32, '#ff5a36', papel), t('Cor de alerta', 223, 119, 56, 12.5, fraco),
      contorno('#4a4a4a', 152, 131, 133, 48), ...([ciano, '#ff5a36', tinta, '#7a6cff'] as const).map((c, i) => disco(c, 160 + i * 30, 143, 26)),
      t('Com o nome ao lado, a altura é a mesma.', 12, 185, 110, 13, fraco), t('Símbolo sem corte ou em cor inventada.', 152, 185, 110, 13, fraco),
    ],
  ],
});
