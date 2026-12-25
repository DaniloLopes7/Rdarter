import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, tabela, topo } from './base';

const papel = '#eff4da', tinta = '#1b2912', lima = '#b9dc3c', cartao = '#dfe8bb', cinza = '#586546';
const t = letrado('Hanken Grotesk');
const alto = (n: string, cor = tinta) => topo(t, ['Folha & Raiz', 'Plano de negócio', '2026 a 2028', n], cor, cor);
const T = { ...TITULO, espacamento: -0.05 };

export const negocio = novo({
  chave: 'negocio',
  nome: 'Plano de negócio',
  descricao: 'Mercado, ponto de equilíbrio e investimento',
  grupo: 'Profissionais',
  para: 'convencer sócios ou banco a apoiar um negócio novo',
  cores: { papel, tinta, destaque: lima, cartao },
  paginas: ['Capa com fita verde', 'O negócio em uma frase e o mercado', 'Quando a conta empata', 'Investimento e equipe'],
  folhas: () => [
    [
      foto('fita-lima', 0, 0, 210, 297, 'Fita verde torcida em camadas', 0), ...alto('1', papel),
      t('Plano de negócio', 9, 21, 190, 92, lima, T),
      caixa(lima, 8, 245, 126, 44, 22), t('Hortas dentro de prédios, cuidadas por quem entende.', 16, 252, 108, 25, tinta, { peso: 500, entrelinha: 1.25, espacamento: -0.025 }),
      caixa(papel, 137, 245, 65, 44, 22), t('R$ 420 mil', 144, 251, 54, 34, tinta, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t('para abrir em três cidades', 144.5, 265, 48, 13, cinza),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      t('Vendemos salada\nque nasce no\ntérreo do prédio.', 8.8, 22, 194, 88, tinta, T),
      ...([['O problema', 'Quatro em cada dez folhas compradas estragam na geladeira.', cartao], ['A saída', 'A horta fica no prédio. A pessoa colhe o que vai comer no dia.', lima], ['Quem paga', 'O condomínio paga por mês, e o valor sai menor que o da academia.', cartao]] as const).flatMap(([a, b, c], i) => { const x = 8 + i * 65.6; return [caixa(c, x, 101, 62.8, 62, 22), t(a, x + 7, 108, 50, 22, tinta, { peso: 600, espacamento: -0.03 }), t(b, x + 7, 124, 50, 14.5, tinta)]; }),
      caixa(tinta, 8, 166, 194, 123, 22), t('O mercado cabe\nem três contas', 16, 174, 86, 36, papel, { peso: 500, entrelinha: 1.1, espacamento: -0.04 }), t('Prédios com mais de 40 apartamentos e área livre no térreo, nas três cidades do plano. Dados fictícios.', 16, 252, 64, 13.5, '#b9c5a2'),
      R(`predios <- c(5200,1450,96)
nome <- c("prédios nas três cidades","têm espaço e sol","são a nossa meta")
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,100),c(0,108))
r <- 49*(predios/max(predios))^.36; y <- 2+r; cor <- c("#34472a","#6f8a35","${lima}")
symbols(rep(50,3),y,circles=r,inches=FALSE,add=TRUE,bg=cor,fg=NA)
alto <- c(y[1]+r[1]-12,y[2]+r[2]-11,y[3]+2)
text(50,alto,format(predios,big.mark=".",decimal.mark=",",trim=TRUE),cex=c(2.3,1.9,1.7),font=2,col=c("${papel}","${papel}","${tinta}"))
text(50,alto-c(6.5,5.5,5),nome,cex=c(1,.9,.72),col=c("${papel}","${papel}","${tinta}"))`, 94, 171, 104, 113),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('3'),
      t('A conta empata\nno mês 14', 8.8, 22, 194, 108, tinta, T),
      R(`receita <- c(4,7,11,15,20,25,30,35,40,45,50,55,60,66,72,78,84,90,96,102,108,114,120,126)
custo <- c(48,49,50,51,52,54,55,56,57,58,60,61,63,65,66,68,69,71,72,74,75,77,78,80)
# desenho
par(bg="${papel}",mar=c(2.4,0,0,0),xaxs="i",yaxs="i")
n <- length(receita); x <- 1:n; m <- max(receita,custo); e <- which(receita>=custo)[1]
s <- seq(1,n,length.out=500); a <- approx(x,receita,s)$y; b <- approx(x,custo,s)$y; antes <- a<b
plot.new(); plot.window(c(1,n),c(0,m*1.08))
polygon(c(s[antes],rev(s[antes])),c(a[antes],rev(b[antes])),col="${cartao}",border=NA); polygon(c(s[!antes],rev(s[!antes])),c(a[!antes],rev(b[!antes])),col="${lima}",border=NA)
lines(x,custo,lwd=3,col="#8a9a6c"); lines(x,receita,lwd=5,col="${tinta}")
segments(e,0,e,receita[e],lty=3,lwd=2,col="${tinta}"); points(e,receita[e],pch=21,cex=3.2,lwd=4,bg="${papel}",col="${tinta}")
text(e-.5,receita[e]+m*.12,paste("mês",e),adj=1,cex=2.1,font=2,col="${tinta}")
text(n-.2,receita[n]-m*.14,"sobra",adj=1,cex=1.3,font=2,col="${tinta}"); text(2,m*.24,"falta",adj=0,cex=1.3,font=2,col="${cinza}")
text(n-.2,custo[n]-m*.07,paste("custo: R$",custo[n],"mil"),adj=1,cex=1.1,col="${cinza}"); text(n-2.6,receita[n]-m*.005,paste("receita: R$",receita[n],"mil"),adj=1,cex=1.1,font=2,col="${tinta}")
k <- c(1,6,12,18,24); mtext(paste("mês",k),1,line=.7,at=k,adj=c(0,.5,.5,.5,1),cex=.95,col="${cinza}")`, 10, 88, 190, 130),
      ...([['62', 'prédios atendidos no ponto de empate'], ['R$ 1.060', 'por prédio, por mês, na média'], ['24 meses', 'para devolver o dinheiro investido']] as const).flatMap(([a, b], i) => { const x = 8 + i * 65.6; return [caixa(i === 2 ? tinta : cartao, x, 228, 62.8, 61, 22), t(a, x + 6.5, 235, 54, 44, i === 2 ? lima : tinta, { peso: 500, espacamento: -0.05, entrelinha: 1.05 }), t(b, x + 7, 252, 46, 14, i === 2 ? papel : cinza)]; }),
    ],
    [
      caixa(lima, 0, 0, 210, 297), ...alto('4'),
      t('Onde entram\nos R$ 420 mil', 8.8, 22, 194, 118, tinta, T),
      caixa(papel, 8, 95, 194, 104, 22),
      tabela([['Uso', 'Valor', 'Parte'], ['Estufas e canteiros', 'R$ 185 mil', '44%'], ['Equipe por seis meses', 'R$ 118 mil', '28%'], ['Veículo refrigerado', 'R$ 67 mil', '16%'], ['Reserva', 'R$ 50 mil', '12%'], ['Total', 'R$ 420 mil', '100%']], 17, 104, 176, tinta, 18, 'Hanken Grotesk'),
      chip('3 sócios', 17, 182, 30, papel, tinta, 13, 'Hanken Grotesk'), chip('9 pessoas', 47, 182, 34, tinta, '', 13, 'Hanken Grotesk'),
      foto('fita-lima', 8, 202, 76, 87, 'Fita verde torcida em camadas', 22), caixa(tinta, 87, 202, 115, 87, 22),
      t('O que oferecemos', 95, 210, 100, 28, papel, { peso: 500, espacamento: -0.035 }), ...['12% de participação', 'Uma cadeira no conselho', 'Contas abertas todo mês'].flatMap((v, i) => [fio('#47583a', 95, 228 + i * 13.5, 99), t(v, 95, 231 + i * 13.5, 90, 16, papel)]),
      t('contato@exemplo.com', 95, 275, 70, 14, lima, { peso: 600 }), icone(ICONES.seta, 185, 273, 10, lima),
    ],
  ],
});
