import { ICONES, R, TITULO, caixa, chip, fio, foto, icone, letrado, novo, tabela, valor } from './base';

const t = letrado('Inter'), numero = valor(t);

const papel = '#e8e9e6', preto = '#0e100f', limao = '#d8f20a', cartao = '#d5d7d3', cinza = '#565a56', claro = '#b8bcb7';
const topo = (n: string, cor = preto) => [
  t('Norte Consultoria', 10, 8.6, 60, 11.5, cor, { peso: 600 }), t('Proposta comercial', 84, 8.6, 50, 11.5, cor),
  t('Nº 014', 146, 8.6, 30, 11.5, cor), t(n, 180, 8.6, 20, 11.5, cor, { alinhamento: 'right', peso: 600 })];

export const proposta = novo({
  chave: 'proposta',
  nome: 'Proposta comercial',
  descricao: 'Etapas, calendário, preço e aceite',
  grupo: 'Profissionais',
  para: 'vender um serviço com etapas, prazo e preço',
  cores: { papel, tinta: preto, destaque: limao, cartao },
  paginas: ['Capa com preço e prazo', 'O que propomos, em 4 etapas', 'Calendário e investimento', 'Próximos passos e aceite'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), ...topo('2026'),
      t('Proposta', 6.6, 21, 170, 150, preto, TITULO),
      t('Menos etapas entre o pedido e a entrega, em 14 semanas.', 167, 27, 35, 12, cinza, { entrelinha: 1.45 }),
      caixa(limao, 8, 66.5, 26, 26, 20), icone(ICONES.asterisco, 13.5, 72, 15, preto, 2.1),
      t('comercial', 30, 58.7, 172.6, 150, preto, { ...TITULO, alinhamento: 'right' }),
      foto('aneis-escuros', 8, 107, 194, 122, 'Escultura abstrata de anéis escuros', 24),
      chip('Para a Cooperativa Raiz', 15, 114, 80, preto, limao),
      t('Como entregar em seis dias o que hoje leva nove', 15, 195, 118, 35, '#ffffff', { entrelinha: 1.12, espacamento: -0.045, peso: 500 }),
      caixa(limao, 8, 232.5, 94, 56.5, 24), ...numero('R$ 180 mil', 'em quatro parcelas iguais', 15, 239, 84, preto, 62),
      icone(ICONES.seta, 88, 239, 8, preto, 1.5),
      caixa(cartao, 105.2, 232.5, 47, 56.5, 24), ...numero('14', 'semanas de trabalho', 111, 239, 38, preto, 62, '#3f433f'),
      caixa(preto, 155.2, 232.5, 46.8, 56.5, 24), ...numero('−3', 'dias em cada entrega', 161, 239, 38, limao, 62, '#e8e9e6'),
      t('Válida até 30 de abril de 2026', 15, 278.5, 80, 11.5, preto), t('5 pessoas', 111, 278.5, 38, 11.5, '#3f433f'), t('meta', 161, 278.5, 36, 11.5, claro),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...topo('2'),
      t('O que\npropomos', 7, 20, 130, 96, preto, TITULO),
      t('Cada pedido passa hoje por onze pessoas. Quatro delas só conferem o que a anterior já conferiu.', 134, 24, 67, 14.5, preto, { entrelinha: 1.45, espacamento: -0.01 }),
      chip('4 etapas', 134, 53, 40, preto), chip('600 horas', 157.5, 53, 40, preto, limao),
      ...([
        ['1 a 3', 'Diagnóstico', 'Acompanhamos 60 pedidos, do primeiro contato à nota fiscal.', limao, preto, preto],
        ['4 a 7', 'Redesenho', 'Cortamos conferências repetidas e juntamos os três formulários.', cartao, preto, '#3f433f'],
        ['8 a 12', 'Implantação', 'Uma filial por vez, com a equipe atual e sem parar a operação.', preto, '#ffffff', claro],
        ['13 e 14', 'Entrega', 'Painel pronto, equipe treinada e contas conferidas.', cartao, preto, '#3f433f'],
      ] as const).flatMap(([sem, nome, d, fundo, cor, fraco], i) => {
        const x = 8 + i * 49.3;
        return [caixa(fundo, x, 80, 46.2, 101, 22), t('Semanas ' + sem, x + 5.5, 86, 38, 11, fraco), t(nome, x + 5.5, 92, 38, 19, cor, { peso: 600, espacamento: -0.035, entrelinha: 1.2 }),
          t(d, x + 5.5, 101.5, 36, 12, fraco, { entrelinha: 1.45 }), t('0' + (i + 1), x + 4.6, 154, 40, 80, cor, { entrelinha: 1, espacamento: -0.06, peso: 400 })];
      }),
      ...([
        ['Uma fila só', 'Pedidos de todas as filiais em ordem de chegada.', preto, '#ffffff', claro],
        ['Um responsável', 'Quem abre o pedido acompanha até a entrega.', limao, preto, preto],
        ['Um painel', 'Atrasos aparecem no mesmo dia, para todos.', cartao, preto, '#3f433f'],
      ] as const).flatMap(([nome, d, fundo, cor, fraco], i) => {
        const y = 184.3 + i * 35.3;
        return [caixa(fundo, 8, y, 59, 32.2, 20), t(nome, 14, y + 5.2, 48, 17, cor, { peso: 600, espacamento: -0.03, entrelinha: 1.2 }), t(d, 14, y + 13.2, 47, 12, fraco, { entrelinha: 1.4 })];
      }),
      foto('aneis-claros', 70.2, 184.3, 131.8, 102.8, 'Escultura abstrata de anéis claros', 24),
      caixa(papel, 146, 245.5, 49, 34.5, 18), ...numero('−32%', 'no tempo entre pedido e entrega', 151.5, 250, 40, preto, 44, cinza),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...topo('3'),
      t('Prazo e\ninvestimento', 7, 20, 150, 96, preto, TITULO),
      icone(ICONES.desce, 188, 24, 12, preto, 1.2),
      caixa(preto, 8, 80, 194, 97, 24),
      t('Calendário', 16, 87, 60, 19, '#ffffff', { peso: 500, espacamento: -0.035, entrelinha: 1.2 }), chip('14 semanas', 171, 86.6, 28, preto, limao),
      R(`etapa <- c("Diagnóstico","Redesenho","Implantação","Entrega")
ini <- c(1,4,8,13)
fim <- c(3,7,12,14)
# desenho
cor <- rep_len(c("#d8f20a","#8f948e","#ffffff"),length(etapa))
par(bg="#0e100f",mar=c(0,0,0,0),xaxs="i",yaxs="i")
plot.new()
plot.window(c(-3.1,14.1),c(4.75,-.25))
segments(0:14,.35,0:14,4.7,col="#2c302d",lwd=1)
text(1:14-.5,.05,1:14,col="#b8bcb7",cex=.95)
r <- diff(par("usr")[1:2])/par("pin")[1]*par("pin")[2]/abs(diff(par("usr")[3:4]))
a <- seq(pi/2,3*pi/2,length.out=40)
for(i in seq_along(etapa)){
  h <- .34
  xa <- ini[i]-1+.06; xb <- fim[i]-.06
  polygon(c(xa+h*r+h*r*cos(a),xb-h*r-h*r*cos(a)),c(i-.05+h*sin(a),i-.05-h*sin(a)),col=cor[i],border=NA)
  text(-3.05,i-.05,etapa[i],col="#ffffff",adj=0,cex=1.1)
  text(xa+.45,i-.05,paste0(fim[i]-ini[i]+1," sem."),col="#0e100f",adj=0,cex=1,font=2)
}`, 16, 100, 178, 70),
      t('Investimento', 10, 187, 80, 24, preto, { peso: 500, espacamento: -0.04, entrelinha: 1.2 }),
      tabela([['Etapa', 'Horas', 'Valor'], ['Diagnóstico', '120', 'R$ 36 mil'], ['Redesenho', '180', 'R$ 54 mil'], ['Implantação', '220', 'R$ 66 mil'], ['Entrega', '80', 'R$ 24 mil'], ['Total', '600', 'R$ 180 mil']], 10, 201, 114, preto, 14),
      t('Valores com impostos. Viagens entre as filiais já incluídas. Troque os números na tabela.', 10, 270, 100, 12, cinza),
      caixa(limao, 133, 180.3, 69, 106.8, 24),
      ...numero('R$ 45 mil', 'por parcela', 139.5, 187, 58, preto, 48),
      ...([['1', 'Assinatura'], ['2', 'Semana 4'], ['3', 'Semana 9'], ['4', 'Semana 14']] as const).flatMap(([n, q], i) => {
        const y = 224 + i * 14.5;
        return [fio(preto, 139.5, y, 56), t(n, 139.5, y + 3.6, 10, 15, preto, { peso: 600 }), t(q, 150, y + 3.6, 45.5, 15, preto, { alinhamento: 'right' })];
      }),
    ],
    [
      caixa(limao, 0, 0, 210, 297), ...topo('4'),
      t('Vamos\ncomeçar?', 6.4, 20, 202, 156, preto, TITULO),
      foto('esferas-escuras', 8, 113, 80, 111, 'Esferas escuras e brilhantes', 24),
      caixa(papel, 91.2, 113, 110.8, 62, 24),
      t('O que pedimos de vocês', 98, 119.5, 96, 19, preto, { peso: 600, espacamento: -0.035, entrelinha: 1.2 }),
      ...['Uma pessoa de contato em cada filial', 'Acesso de leitura ao sistema de pedidos', 'Uma reunião de 40 minutos por semana'].flatMap((v, i) => [fio('#b5b8b3', 98, 132 + i * 13.4, 97), t(v, 98, 135.6 + i * 13.4, 97, 13.5, preto)]),
      caixa(preto, 91.2, 178.2, 53.8, 45.8, 22), ...numero('15', 'anos de operação', 97.5, 184, 42, '#ffffff', 56, claro),
      caixa(preto, 148.2, 178.2, 53.8, 45.8, 22), ...numero('62', 'projetos entregues', 154.5, 184, 42, '#ffffff', 56, claro),
      t('Aceite', 10, 234, 60, 24, preto, { peso: 500, espacamento: -0.04, entrelinha: 1.2 }),
      fio(preto, 10, 264, 90), t('Pela Norte Consultoria', 10, 266.5, 90, 12, preto, { peso: 600 }), t('Nome, cargo e data', 10, 271.5, 90, 12, preto),
      fio(preto, 110, 264, 90), t('Pela Cooperativa Raiz', 110, 266.5, 90, 12, preto, { peso: 600 }), t('Nome, cargo e data', 110, 271.5, 90, 12, preto),
      t('contato@exemplo.com', 10, 284, 60, 12, preto), t('(00) 0000-0000', 110, 284, 60, 12, preto),
    ],
  ],
});
