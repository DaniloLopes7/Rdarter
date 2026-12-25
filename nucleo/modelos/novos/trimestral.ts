import { R, caixa, fio, letrado, novo, tabela } from './base';

const papel = '#ffffff', tinta = '#0a0a0a', cinza = '#767676', cartao = '#ededed';
const t = letrado('Inter');
const X = [10, 58.5, 107, 155.5] as const;
const grade = (cor: string) => X.slice(1).map((x) => caixa(cor, x - 3, 0, 0.3, 297));
const linha = (textos: readonly string[], y: number, cor: string) => textos.flatMap((v, i) => (v ? [t(v, X[i]!, y, 44, 12, cor, { peso: i ? 400 : 600, entrelinha: 1.4 })] : []));

export const trimestral = novo({
  chave: 'trimestral',
  nome: 'Relatório trimestral',
  descricao: 'Grade suíça, preto no branco, sem imagem',
  grupo: 'Básicos',
  para: 'mostrar o resultado de um trimestre, semana a semana',
  cores: { papel, tinta, destaque: cinza, cartao },
  paginas: ['Capa com o trimestre gigante', 'Treze semanas em colunas', 'Contas por linha de produto', 'Três decisões'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...grade(cartao),
      ...linha(['Oficina Paralelo', 'Relatório trimestral', 'Julho a setembro', '2025'], 10, tinta),
      t('O trimestre em\ntreze semanas', 9.6, 58, 150, 62, tinta, { peso: 500, entrelinha: 1.05, espacamento: -0.05 }),
      ...linha(['R$ 1,94 mi\nde vendas', '+8% sobre o\ntrimestre anterior', '1.312 pedidos\nentregues', '3 decisões\npara outubro'], 104, tinta),
      t('T3', 2, 124, 206, 640, tinta, { peso: 600, entrelinha: 1, espacamento: -0.09 }),
    ],
    [
      caixa(papel, 0, 0, 210, 297),
      ...linha(['Vendas por semana', 'em milhares de reais', '', '2'], 10, tinta),
      t('Agosto parou.\nSetembro\ncorreu atrás.', 9, 22, 180, 88, tinta, { peso: 500, entrelinha: 1, espacamento: -0.055 }),
      R(`venda <- c(152,158,149,161,138,121,112,118,146,163,171,174,177)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
n <- length(venda); melhor <- which.max(venda); pior <- which.min(venda)
plot.new(); plot.window(c(0,n),c(0,max(venda)*1.09))
rect(1:n-.985,0,1:n-.015,venda,col="${tinta}",border=NA)
rect(pior-.985,0,pior-.015,venda[pior],col="#b9b9b9",border=NA)
text(1:n-.5,venda,venda,pos=3,offset=.45,cex=1.25,font=2,col="${tinta}")
text(1:n-.5,max(venda)*.035,1:n,cex=1.05,col=ifelse(1:n==pior,"${tinta}","#ffffff"))`, 0, 104, 210, 193),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...linha(['Contas', 'por linha de produto', '', '3'], 10, tinta),
      t('Móveis pagam\nas contas', 9, 22, 190, 88, tinta, { peso: 500, entrelinha: 1, espacamento: -0.055 }),
      fio(tinta, 10, 80, 190, 0.8),
      R(`antes <- c(742,498,361,195)
agora <- c(836,521,342,241)
linha <- c("Móveis","Luminárias","Tecidos","Reparos")
# desenho
par(mfrow=c(1,length(linha)),bg="${papel}",mar=c(2.2,0,2.6,1.6),xaxs="i",yaxs="i")
topo <- max(antes,agora)
for(i in seq_along(linha)){
  plot.new(); plot.window(c(0,2),c(0,topo*1.1))
  rect(0,0,.97,antes[i],col="#d4d4d4",border=NA); rect(1.03,0,2,agora[i],col="${tinta}",border=NA)
  text(c(.485,1.515),c(antes[i],agora[i]),c(antes[i],agora[i]),pos=3,cex=1.3,font=c(1,2),col="${tinta}")
  mtext(linha[i],3,line=.9,adj=0,cex=.95,font=2,col="${tinta}"); mtext(c("T2","T3"),1,line=.6,at=c(.485,1.515),cex=.75,col="#767676")
}`, 10, 85, 194, 96),
      fio(tinta, 10, 188, 190, 0.8),
      tabela([['Linha', 'Pedidos', 'Vendas', 'Margem', 'Sobre o T2'], ['Móveis', '318', 'R$ 836 mil', '41%', '+13%'], ['Luminárias', '427', 'R$ 521 mil', '38%', '+5%'], ['Tecidos', '392', 'R$ 342 mil', '29%', '−5%'], ['Reparos', '175', 'R$ 241 mil', '52%', '+24%'], ['Total', '1.312', 'R$ 1.940 mil', '39%', '+8%']], 10, 193, 190, tinta, 15),
      ...linha(['Nota', 'Dados fictícios. Troque os números nos gráficos e na tabela.', 'Margem antes de impostos e do aluguel.', 'Fonte: sistema de pedidos'], 266, cinza),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...grade('#2a2a2a'), ...linha(['Decisões', 'para outubro', '', '4'], 10, papel),
      ...([['1', 'Parar a linha de tecidos crus', 'Ela ocupa 20% do estoque e vende menos a cada mês. O que sobrou vira forro dos móveis.'], ['2', 'Contratar para reparos', 'É a maior margem da casa, e a fila de espera já passa de três semanas.'], ['3', 'Férias em agosto', 'As vendas param de qualquer jeito. A equipe descansa junta e volta para setembro.']] as const).flatMap(([n, a, b], i) => {
        const y = 40 + i * 82;
        return [fio(papel, 10, y, 190, 0.8), t(n, 7, y - 1, 60, 250, papel, { peso: 600, entrelinha: 1.1, espacamento: -0.06 }), t(a, X[1], y + 6, 140, 40, papel, { peso: 500, entrelinha: 1.05, espacamento: -0.045 }), t(b, X[2], y + 42, 86, 15, '#c4c4c4')];
      }),
    ],
  ],
});
