import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, topo } from './base';

const papel = '#f3effc', tinta = '#120c1d', lilas = '#b79cff', cartao = '#e2d8fb';
const t = letrado('DM Sans');
const alto = (n: string, cor = tinta) => topo(t, ['Estúdio Prisma', 'Estudo de caso', 'Clínica Aurora', n], cor, cor);
const T = { ...TITULO, espacamento: -0.055 };

export const caso = novo({
  chave: 'caso',
  nome: 'Estudo de caso',
  descricao: 'Um problema, o que foi feito e o antes e depois',
  grupo: 'Artísticos',
  para: 'contar como um cliente resolveu um problema',
  cores: { papel, tinta, destaque: lilas, cartao },
  paginas: ['Capa com cristal', 'O problema e as três mudanças', 'Antes e depois em seis medidas', 'Fala do cliente e convite'],
  folhas: () => [
    [
      foto('cristal-lilas', 0, 0, 210, 297, 'Cristal lilás com reflexos', 0), ...alto('2026'),
      t('A fila sumiu', 6.5, 19, 202, 148, tinta, T),
      caixa(tinta, 8, 247, 194, 42, 24), t('Como uma clínica de bairro cortou a espera de 74 para 19 minutos sem contratar ninguém.', 16, 254, 118, 19.5, papel, { peso: 500, entrelinha: 1.35, espacamento: -0.015 }), chip('4 minutos de leitura', 148, 255, 48, tinta, lilas, 11.5, 'DM Sans'), icone(ICONES.seta, 183, 272, 10, lilas),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('O problema\nnão era gente', 8.5, 22, 196, 112, tinta, T),
      t('A clínica pediu mais dois médicos. Antes disso, sentamos na recepção por uma semana, com um cronômetro. O médico ficava parado um quarto do tempo: esperava exame, ficha e sala.', 10, 88, 128, 21, tinta, { entrelinha: 1.45, espacamento: -0.01 }),
      caixa(lilas, 146, 88, 56, 56, 28), t('26%', 152, 96, 48, 60, tinta, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t('do tempo do médico era espera', 153, 118, 40, 14, tinta),
      ...([['Ficha antes', 'A pessoa preenche em casa, pelo celular. Na recepção, só confere.', 82], ['Exame primeiro', 'Pressão e peso saem da sala do médico e vão para um balcão na entrada.', 104], ['Sala pronta', 'Uma luz na porta avisa a limpeza. A troca caiu de nove para três minutos.', 126]] as const).flatMap(([a, b, h], i) => {
        const x = 8 + i * 65.6, y = 289 - h, escuro = i === 2;
        return [caixa(escuro ? tinta : i ? lilas : cartao, x, y, 62.8, h, 24), t(String(i + 1), x + 7, y + 6, 30, 58, escuro ? lilas : tinta, { peso: 400, entrelinha: 1.05 }), t(a, x + 7.5, y + h - 48, 50, 23, escuro ? papel : tinta, { peso: 600, espacamento: -0.03, entrelinha: 1.15 }), t(b, x + 7.5, y + h - 35, 49, 14, escuro ? papel : tinta, { entrelinha: 1.4 })];
      }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel),
      t('Antes, depois', 8.5, 22, 196, 112, papel, T),
      R(`medida <- c("Espera, em minutos","Faltas, em %","Atrasos, em %","Consultas por dia","Notas acima de 8, em %","Voltaram no ano, em %")
antes <- c(74,31,46,38,52,44)
depois <- c(19,14,12,51,88,67)
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,100),c(0,110)); n <- length(medida)
solta <- function(v,d){ o <- order(v); y <- v[o]; for(k in 1:60) for(i in 2:length(y)) if(y[i]-y[i-1]<d){ m <- (d-(y[i]-y[i-1]))/2; y[i] <- y[i]+m; y[i-1] <- y[i-1]-m }; r <- v; r[o] <- y; r }
u <- function(v) 6+v/max(antes,depois)*92
a <- u(antes); b <- u(depois); ya <- solta(a,5.4); yb <- solta(b,5.4); caiu <- depois<antes
rect(33,1,33.25,109,col="#3b3252",border=NA); rect(64.75,1,65,109,col="#3b3252",border=NA)
s <- seq(0,1,length.out=80); k <- s*s*(3-2*s)
for(i in order(!caiu)) lines(33+32*s,a[i]+(b[i]-a[i])*k,lwd=5,col=if(caiu[i]) "${lilas}" else "${papel}")
points(rep(33.1,n),a,pch=19,cex=1.9,col=ifelse(caiu,"${lilas}","${papel}")); points(rep(64.9,n),b,pch=19,cex=1.9,col=ifelse(caiu,"${lilas}","${papel}"))
text(31,ya,antes,adj=1,cex=1.5,col="#a79fb8"); text(67,yb,depois,adj=0,cex=1.7,font=2,col="${papel}"); text(73.5,yb,medida,adj=0,cex=1.05,col=ifelse(caiu,"${lilas}","${papel}"))
text(31,107,"janeiro",adj=1,cex=1.1,col="#a79fb8"); text(67,107,"junho",adj=0,cex=1.1,font=2,col="${papel}")`, 10, 62, 192, 158),
      caixa('#231a36', 8, 228, 95.5, 61, 24), t('−74%', 15, 235, 84, 74, lilas, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t('de espera, com a mesma equipe e o mesmo prédio', 16, 263, 70, 15, papel),
      caixa(papel, 106.5, 228, 95.5, 61, 24), t('+13', 113.5, 235, 84, 74, tinta, { peso: 500, espacamento: -0.06, entrelinha: 1.05 }), t('consultas por dia, sem abrir mais cedo nem fechar mais tarde', 114.5, 263, 74, 15, tinta),
    ],
    [
      caixa(lilas, 0, 0, 210, 297), ...alto('4'),
      t('“A sala de\nespera virou\nsó uma sala.”', 6, 26, 200, 138, tinta, { ...T, entrelinha: 1.02 }),
      t('Coordenadora da Clínica Aurora', 10, 145, 90, 15, tinta, { peso: 600 }), t('Fala fictícia, para mostrar o lugar do depoimento', 10, 152, 120, 13, tinta),
      foto('cristal-lilas', 8, 172, 95.5, 117, 'Cristal lilás com reflexos', 24), caixa(tinta, 106.5, 172, 95.5, 117, 24),
      t('Tem uma fila\naí também?', 114, 181, 84, 36, papel, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t('Passamos uma semana com vocês e entregamos um mapa do que trava. Se não acharmos nada, não cobramos.', 114.5, 208, 74, 15.5, cartao, { entrelinha: 1.5 }), fio('#3b3252', 114.5, 262, 79), t('contato@exemplo.com', 114.5, 268, 60, 14.5, lilas, { peso: 600 }), icone(ICONES.seta, 184, 266, 10, lilas),
    ],
  ],
});
