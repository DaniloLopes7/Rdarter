import { R, caixa, em, fio, foto, letrado, novo, peca, tabela } from './base';

const papel = '#ecebe7', tinta = '#141414', laranja = '#ff5a1f', cartao = '#d9d7d0', cinza = '#5c5a55';
const t = letrado('Inter'), m = letrado('JetBrains Mono');
const faixa = (x: number, y: number, w: number, h: number, a = tinta, b = laranja) => em(peca('faixa', '<div></div>', `div {height: 100%; background: repeating-linear-gradient(135deg, ${a} 0 14px, ${b} 14px 28px);}`, {}), x, y, w, h);
const alto = (nome: string, n: string, cor = tinta) => [m('OBRA 014', 10, 10, 40, 12, cor, { peso: 600 }), m(nome, 62, 10, 90, 12, cor), m(n + '/4', 170, 10, 30, 12, cor, { alinhamento: 'right', peso: 600 }), fio(cor, 10, 17, 190, 0.4)];

export const obra = novo({
  chave: 'obra',
  nome: 'Relatório de obra',
  descricao: 'Avanço, cronograma, custos e pendências',
  grupo: 'Profissionais',
  para: 'acompanhar uma obra ou um projeto com prazo',
  cores: { papel, tinta, destaque: laranja, cartao },
  paginas: ['Capa com o avanço da obra', 'Cronograma com o avanço de cada etapa', 'Previsto e realizado, com custos', 'Pendências e próxima visita'],
  folhas: () => [
    [
      caixa(laranja, 0, 0, 210, 297), ...alto('RELATÓRIO DE OBRA', '1'),
      t('62%', 5, 16, 204, 364, tinta, { peso: 600, entrelinha: 1, espacamento: -0.085 }),
      foto('lajes-obra', 0, 116, 210, 128, 'Prédio de concreto em construção, com escoras entre as lajes', 0),
      faixa(0, 240, 210, 8),
      t('Residencial\nAlto da Serra', 9.4, 254, 120, 50, tinta, { peso: 600, entrelinha: 1.02, espacamento: -0.045 }),
      m('MÊS 08 DE 13\nAGOSTO DE 2026\n12 PAVIMENTOS', 140, 256.5, 60, 12.5, tinta, { alinhamento: 'right', peso: 500, entrelinha: 1.6 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('CRONOGRAMA', '2'),
      t('Oito meses de obra,\numa semana de atraso', 9.2, 24, 190, 70, tinta, { peso: 600, entrelinha: 1.02, espacamento: -0.055 }),
      caixa(tinta, 8, 72, 194, 142),
      R(`etapa <- c("Fundação","Estrutura","Alvenaria","Instalações","Fachada","Acabamento","Entrega")
inicio <- c(1,2,5,6,8,9,13)
fim <- c(3,8,9,11,11,13,13)
feito <- c(100,96,70,45,10,0,0)
mes_atual <- 8
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(etapa); total <- max(fim)
plot.new(); plot.window(c(-4.2,total+.1),c(n+.6,-.35))
abline(v=0:total,col="#2b2b2b"); text(1:total-.5,0,sprintf("%02d",1:total),cex=.95,family="mono",col=ifelse(1:total==mes_atual,"${laranja}","#8d8b86"))
rect(mes_atual-1,.35,mes_atual,n+.6,col="#262626",border=NA)
for(i in 1:n){
  a <- inicio[i]-1; b <- fim[i]; k <- a+(b-a)*feito[i]/100
  rect(a+.04,i-.26,b-.04,i+.26,col="#4a4a48",border=NA); if(feito[i]>0) rect(a+.04,i-.26,k-.04,i+.26,col="${laranja}",border=NA)
  text(-4.1,i,etapa[i],adj=0,cex=1.15,col="#ecebe7"); text(-.25,i,paste0(feito[i],"%"),adj=1,cex=1.05,font=2,family="mono",col=if(feito[i]>0) "${laranja}" else "#8d8b86")
}
segments(mes_atual-.2,.35,mes_atual-.2,n+.6,col="#ecebe7",lwd=2,lty=3)`, 13, 77, 184, 132),
      ...([['8', 'lajes concretadas de 12'], ['146', 'pessoas no canteiro, na média'], ['7 dias', 'de atraso, por causa da chuva']] as const).flatMap(([a, b], i) => { const x = 8 + i * 65.6, cor = i === 2 ? tinta : tinta; return [caixa(i === 2 ? laranja : cartao, x, 217, 62.8, 50), t(a, x + 5.5, 221, 56, 66, cor, { peso: 600, espacamento: -0.06, entrelinha: 1.05 }), m(b, x + 6, 245, 50, 12.5, cor, { entrelinha: 1.45 })]; }),
      m('Laranja: feito. Cinza: por fazer. A linha pontilhada marca hoje.\nDados fictícios. Troque os meses e o avanço no código do gráfico.', 10, 274, 180, 11.5, cinza, { entrelinha: 1.55 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('CUSTO E PRAZO', '3'),
      t('Previsto contra feito', 9.2, 24, 196, 70, tinta, { peso: 600, entrelinha: 1.02, espacamento: -0.055 }),
      R(`previsto <- c(3,8,15,24,34,45,56,65,74,83,91,97,100)
feito <- c(3,9,17,26,35,44,53,62)
# desenho
par(bg="${papel}",mar=c(2.2,2.6,.6,0),xaxs="i",yaxs="i")
n <- length(previsto); h <- length(feito)
plot.new(); plot.window(c(0,n),c(0,104))
abline(h=seq(0,100,25),col="#cbc9c1"); mtext(paste0(seq(0,100,25),"%"),2,at=seq(0,100,25),las=1,line=.4,cex=.85,family="mono",col="${cinza}")
for(i in 1:n) rect(i-.94,0,i-.06,previsto[i],col=NA,border="#8d8b86",lwd=1.4)
rect(1:h-.94,0,1:h-.06,feito,col=c(rep("${tinta}",h-1),"${laranja}"),border=NA)
cabe <- feito>=8
text(1:h-.5,feito,paste0(feito,"%"),pos=ifelse(cabe,1,3),cex=.95,font=2,col=ifelse(cabe & 1:h<h,"#ffffff","${tinta}"))
mtext(sprintf("%02d",1:n),1,at=1:n-.5,line=.6,cex=.9,family="mono",col="${cinza}")`, 10, 54, 190, 108),
      faixa(10, 169, 190, 5),
      tabela([['Conta', 'Orçado', 'Gasto', 'Diferença'], ['Material', 'R$ 6,2 mi', 'R$ 4,1 mi', '+2%'], ['Mão de obra', 'R$ 4,8 mi', 'R$ 3,0 mi', '−1%'], ['Máquinas', 'R$ 1,9 mi', 'R$ 1,3 mi', '+4%'], ['Projeto', 'R$ 0,9 mi', 'R$ 0,8 mi', '0%'], ['Total', 'R$ 13,8 mi', 'R$ 9,2 mi', '+1%']], 10, 180, 120, tinta, 13.5),
      caixa(tinta, 138, 181, 64, 68), t('R$ 9,2 mi', 143.5, 186, 56, 42, laranja, { peso: 600, espacamento: -0.055, entrelinha: 1.1 }), m('gastos até agosto, dois terços do orçamento', 144, 202, 52, 12.5, papel, { entrelinha: 1.5 }), m('SALDO\nR$ 4,6 mi', 144, 231, 52, 12.5, papel, { peso: 600, entrelinha: 1.5 }),
      m('Contorno: previsto. Cheio: feito. A diferença compara o gasto com o orçado para as etapas já executadas.', 10, 262, 150, 11.5, cinza, { entrelinha: 1.55 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('PENDÊNCIAS', '4', papel),
      foto('lajes-detalhe', 118, 26, 84, 94, 'Quina de duas lajes de concreto com escoras', 0), caixa(laranja, 118, 120, 84, 26), m('PRÓXIMA VISITA\n9 DE SETEMBRO, 8H', 124, 126, 74, 13, tinta, { peso: 600, entrelinha: 1.55 }),
      t('O que\ntrava\na obra', 8.5, 23, 110, 124, papel, { peso: 600, entrelinha: 0.98, espacamento: -0.06 }),
      ...([['ALTA', 'Licença do elevador', 'Prefeitura', '2 set.'], ['ALTA', 'Entrega do vidro da fachada', 'Compras', '5 set.'], ['MÉDIA', 'Laudo da laje 7', 'Engenharia', '8 set.'], ['MÉDIA', 'Troca do gerador', 'Canteiro', '12 set.'], ['BAIXA', 'Placa da rua de trás', 'Segurança', '20 set.']] as const).flatMap(([p, a, b, c], i) => {
        const y = 158 + i * 20;
        return [fio('#4a4a48', 10, y, 190), caixa(p === 'ALTA' ? laranja : p === 'MÉDIA' ? papel : '#4a4a48', 10, y + 5.5, 20, 7.5), m(p, 10, y + 6.7, 20, 11.5, p === 'BAIXA' ? papel : tinta, { peso: 600, alinhamento: 'center' }), t(a, 37, y + 4.6, 96, 21, papel, { peso: 500, espacamento: -0.02 }), m(b, 134, y + 6.5, 40, 12.5, '#b5b2aa'), m(c, 172, y + 6.5, 28, 12.5, papel, { alinhamento: 'right', peso: 600 })];
      }),
      fio('#4a4a48', 10, 258, 190), m('Responsável: nome e registro\nengenharia@exemplo.com', 10, 268, 100, 12.5, papel, { entrelinha: 1.6 }), faixa(134, 268, 66, 14),
    ],
  ],
});
