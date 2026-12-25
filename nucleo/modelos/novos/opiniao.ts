import { R, TITULO, caixa, fio, letrado, novo, topo } from './base';

const papel = '#fbf3e4', tinta = '#1b1a3a', vermelho = '#ce352e', cartao = '#efe2c8', azul = '#2d4ee0', cinza = '#6d6a78';
const t = letrado('DM Sans');
const T = { ...TITULO, espacamento: -0.055 };
const alto = (n: string, cor = tinta) => topo(t, ['Voz da Cidade', 'Pesquisa de opinião', 'Junho de 2026', n], cor, cor);

export const opiniao = novo({
  chave: 'opiniao',
  nome: 'Pesquisa de opinião',
  descricao: 'Vermelho e azul, com barras opostas',
  grupo: 'Básicos',
  para: 'mostrar quem concorda e quem discorda, pergunta por pergunta',
  cores: { papel, tinta, destaque: vermelho, cartao },
  paginas: ['Capa com o placar', 'Seis frases, de discordo a concordo', 'Quem respondeu o quê', 'Como foi feita'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), caixa(azul, 0, 0, 210, 188), caixa(vermelho, 0, 188, 210, 109), ...alto('1', papel), t('Sim', 3, 12, 206, 400, papel, { peso: 500, entrelinha: 1, espacamento: -0.07 }), t('63%', 9, 128, 120, 150, papel, T), t('querem o centro sem carro aos domingos', 122, 146, 76, 21, papel, { peso: 500, entrelinha: 1.3, espacamento: -0.02 }),
      t('Não', 7, 188, 130, 160, papel, { peso: 500, entrelinha: 1.1, espacamento: -0.06 }), t('37%', 122, 200, 80, 100, papel, { ...T, entrelinha: 1.1 }), t('1.012 pessoas ouvidas na rua, em 24 bairros. Dados fictícios.', 10, 272, 130, 15.5, papel),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'), t('Concorda ou\ndiscorda?', 8, 20, 200, 116, tinta, T),
      R(`frase <- c("O centro fica melhor sem carro","Eu iria mais ao centro","O comércio vai vender menos","O ônibus dá conta","Deveria valer também no sábado","A prefeitura ouviu os bairros")
nada <- c(14,12,18,29,27,34)
pouco <- c(16,15,20,24,22,27)
algo <- c(26,31,27,28,24,22)
muito <- c(41,38,24,12,19,8)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(frase); o <- order(-(algo+muito)); m <- max(nada+pouco,algo+muito); plot.new(); plot.window(c(-m,m)*1.02,c(n,0)); cor <- c("${vermelho}","#f9a39c","#a3b3f5","${azul}")
for(k in 1:n){ i <- o[k]; y0 <- k-.56; y1 <- k-.14; text(-m,k-.76,frase[i],adj=c(0,.5),cex=1.35,font=2,col="${tinta}"); x <- c(-pouco[i]-nada[i],-pouco[i],0,algo[i],algo[i]+muito[i]); rect(x[-5],y0,x[-1],y1,col=cor,border=NA)
  text((x[-5]+x[-1])/2,(y0+y1)/2,c(nada[i],pouco[i],algo[i],muito[i]),cex=1.35,font=2,col=c("${papel}","${tinta}","${tinta}","${papel}")) }
segments(0,.36,0,n,lwd=2.5,col="${tinta}")`, 10, 82, 190, 174),
      ...([['Discorda muito', vermelho], ['Discorda um pouco', '#f9a39c'], ['Concorda um pouco', '#a3b3f5'], ['Concorda muito', azul]] as const).flatMap(([a, c], i) => [caixa(c, 10 + i * 48, 264, 5, 5), t(a, 17 + i * 48, 263.6, 40, 13.5, tinta)]), t('Em %. O que falta para 100 é de quem não soube responder.', 10, 276, 150, 14, cinza),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel), t('A idade\ndivide mais', 8, 20, 200, 124, papel, T),
      R(`grupo <- c("16 a 24","25 a 39","40 a 59","60 ou mais","A pé","De ônibus","De carro","Centro","Zona norte","Zona sul")
tema <- c("Idade","Idade","Idade","Idade","Como anda","Como anda","Como anda","Onde mora","Onde mora","Onde mora")
sim <- c(81,72,58,43,76,68,49,70,59,62)
media <- 63
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
g <- unique(tema); n <- length(sim); y <- seq_len(n)+(match(tema,g)-1)*.75; plot.new(); plot.window(c(0,190),c(max(y)+.7,.2)); r <- range(sim); esc <- function(v) 74+(v-r[1])/diff(r)*104
segments(esc(media),.3,esc(media),max(y)+.6,lty=2,lwd=1.6,col="#8f8db5"); text(esc(media)+2,.45,paste0("média ",media,"%"),adj=c(0,.5),cex=1.1,col="#b9b7d8")
for(q in g){ w <- which(tema==q); text(0,y[w[1]],q,adj=c(0,.5),cex=1.25,col="#b9b7d8"); if(q!=g[1]) segments(0,y[w[1]]-.87,190,y[w[1]]-.87,col="#3c3a63") }
text(66,y,grupo,adj=c(1,.5),cex=1.3,font=2,col="${papel}"); cor <- ifelse(sim>=media,"#6f8bff","${vermelho}"); segments(esc(media),y,esc(sim),y,lwd=5,col=cor); points(esc(sim),y,pch=19,cex=4.3,col=cor); text(esc(sim),y,sim,cex=1.1,font=2,col="${papel}")`, 10, 90, 190, 180), t('Quem disse sim, em %. Azul: acima da média.', 10, 277, 130, 14, '#b9b7d8'),
    ],
    [
      caixa(vermelho, 0, 0, 210, 297), ...alto('4', papel), t('Como\nperguntamos', 8, 20, 202, 118, papel, T),
      ...([['1.012', 'pessoas com 16 anos ou mais, na rua'], ['24', 'bairros, com cota de idade e sexo'], ['± 3', 'pontos de margem, para mais ou para menos'], ['4 dias', 'de 5 a 8 de junho, manhã e tarde']] as const).flatMap(([a, b], i) => { const x = 8 + (i % 2) * 98.5, y = 96 + Math.floor(i / 2) * 65, f = [papel, tinta, azul, cartao][i]!, c = i === 1 || i === 2 ? papel : tinta; return [caixa(f, x, y, 95.5, 62, 24), t(a, x + 6.5, y + 4, 86, 78, c, { peso: 500, espacamento: -0.055, entrelinha: 1.1 }), t(b, x + 7.5, y + 36, 74, 17, c)]; }),
      fio(papel, 10, 236, 190), t('A pergunta foi:', 10, 241, 60, 15, papel, { peso: 600 }), t('“Você é a favor ou contra fechar o centro para carros aos domingos, das 8h às 18h?”', 9.5, 249, 180, 25, papel, { peso: 500, entrelinha: 1.25, espacamento: -0.03 }), t('dados@exemplo.com', 10, 280, 90, 14, papel),
    ],
  ],
});
