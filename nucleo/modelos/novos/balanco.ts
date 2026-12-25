import { R, caixa, em, fio, foto, letrado, novo, peca, tabela } from './base';

const preto = '#121413', papel = '#eef0ec', salvia = '#a9b2a8', nevoa = '#dde1db', cinza = '#5b625c';
const t = letrado('Inter');
const etiqueta = (v: string, x: number, y: number, w: number, claro = false) => em(peca('etiqueta', '<span>{{texto}}</span>',
  `span {display: inline-block; font: 500 11.5px/1 Inter, sans-serif; padding: 8px 14px 8.5px; border-radius: 99px; ${claro ? `background: ${papel}; color: ${preto};` : `border: 1px solid ${preto}; color: ${preto};`}}`, { texto: v }), x, y, w);
const seta = (x: number, y: number, cor: string, giro = 0) => em(peca('seta', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.4"></circle><path d="M8.5 15.5l7-7M9.8 8.5h5.7v5.7"></path></svg>',
  `svg {display: block; width: 100%; transform: rotate(${giro}deg);} circle, path {fill: none; stroke: ${cor}; stroke-width: .9;}`, {}), x, y, 8.4, 8.4);
const topo = (nome: string, n: string) => [seta(10, 11, preto), etiqueta(nome, 21, 11.1, 70), t('Aurora Engenharia', 118, 12.4, 60, 11.5, cinza, { alinhamento: 'right' }), t(n, 182, 12.4, 18, 11.5, preto, { alinhamento: 'right', peso: 600 })];
const numero = (valor: string, legenda: string, x: number, y: number, w: number, cor: string) => [
  t(valor, x, y, w, 36, cor, { entrelinha: 1.1, espacamento: -0.045, peso: 500 }), t(legenda, x, y + 12.5, w, 12, cor, { entrelinha: 1.35 })];
const lista = (itens: string[], cor: string, traco: string) => peca('lista', `<ul>${itens.map((_, i) => `<li>{{item${i + 1}}}</li>`).join('')}</ul>`,
  `ul {margin: 0; padding: 0; list-style: none; font: 400 12.5px/1.45 Inter, sans-serif; color: ${cor};} li {padding: 9px 0 10px; border-top: 1px solid ${traco};}`,
  Object.fromEntries(itens.map((v, i) => ['item' + (i + 1), v])));

export const balanco = novo({
  chave: 'balanco',
  nome: 'Balanço anual',
  descricao: 'O ano em números, com o plano do próximo',
  grupo: 'Profissionais',
  para: 'fechar o ano de uma empresa',
  cores: { papel, tinta: preto, destaque: salvia, cartao: nevoa },
  paginas: ['Capa com o ano e três números', 'O que travou, destravou e muda', 'Receita por trimestre e por tipo', 'Plano do próximo ano e contato'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297),
      caixa(preto, 8, 8, 194, 146, 22),
      etiqueta('Relatório anual', 16, 16, 60, true),
      t('2025', 74, 9, 122, 176, papel, { alinhamento: 'right', entrelinha: 1.1, espacamento: -0.07, peso: 400 }),
      t('Balanço', 15, 104, 120, 78, papel, { entrelinha: 1.05, espacamento: -0.055, peso: 400 }),
      t('do ano', 15, 124, 80, 78, papel, { entrelinha: 1.05, espacamento: -0.055, peso: 400 }),
      seta(80, 133.4, salvia),
      t('Resultados de janeiro a dezembro, com as contas de cada trimestre e o plano para o ano seguinte.', 138, 128, 56, 11.5, '#b9c0b7', { alinhamento: 'right', entrelinha: 1.5 }),
      foto('fachada-curva', 8, 158, 95, 82, 'Dois volumes curvos de metal contra o céu', 22),
      caixa(salvia, 107, 158, 95, 39, 22),
      ...numero('R$ 5,2 mi', 'de receita no ano', 114, 166, 80, preto),
      caixa(nevoa, 107, 201, 45.5, 39, 22),
      ...numero('+18%', 'sobre 2024', 113, 209, 36, preto),
      caixa(preto, 156.5, 201, 45.5, 39, 22),
      ...numero('37', 'obras entregues', 162.5, 209, 36, papel),
      t('Aurora Engenharia', 10, 252, 60, 14, preto, { peso: 600 }),
      t('Projeto, obra e manutenção de edifícios de pequeno e médio porte.', 10, 259, 62, 12, cinza),
      t('Dados fictícios. Troque os números no gráfico e na tabela da página 3.', 107, 252, 60, 12, cinza),
      t('1 / 4', 180, 252, 20, 12, preto, { alinhamento: 'right', peso: 600 }),
      fio(preto, 10, 282, 190),
      t('Janeiro de 2026', 10, 284.5, 60, 11, cinza),
      t('contato@exemplo.com', 130, 284.5, 70, 11, cinza, { alinhamento: 'right' }),
    ],
    [
      caixa(papel, 0, 0, 210, 297),
      ...topo('Visão geral', '2'),
      em(peca('frase', '<p>{{forte}} <span>{{fraco}}</span></p>', `p {margin: 0; font: 500 35px/1.2 Inter, sans-serif; letter-spacing: -.045em; color: ${preto};} span {color: #79817a;}`,
        { forte: 'Crescemos 18% com a mesma equipe.', fraco: 'O ganho veio de obras menores, entregues no prazo e com menos retrabalho.' }), 10, 34, 184),
      foto('fachada-vidro', 8, 82, 194, 84, 'Fachada curva de vidro vista de baixo', 22),
      ...([
        ['O que travou', 182, nevoa, preto, '#b9c0b7', ['Licenças demoraram a sair', 'Aço subiu 11% no segundo trimestre', 'Duas obras pararam por chuva'], '74 dias', 'de espera por licença'],
        ['O que destravou', 194, preto, papel, '#3b403c', ['Compra de material por lote', 'Visita semanal em toda obra', 'Projeto fechado antes da fundação'], '98%', 'das obras no prazo'],
        ['O que muda', 206, salvia, preto, '#8a948a', ['Equipe própria de elétrica', 'Segundo canteiro na zona norte'], '60 dias', 'é a meta por licença'],
      ] as const).flatMap(([nome, y, fundo, cor, traco, itens, valor, legenda], i) => {
        const x = 8 + i * 66;
        return [t(nome, x + 1, y - 0.5, 62, 21, preto, { entrelinha: 1.2, espacamento: -0.035, peso: 500 }), caixa(fundo, x, y + 9, 62, 280 - y, 22), em(lista([...itens], cor, traco), x + 7, y + 15, 48), ...numero(valor, legenda, x + 6.5, 264, 50, cor)];
      }),
    ],
    [
      caixa(papel, 0, 0, 210, 297),
      ...topo('Resultados', '3'),
      t('Receita por trimestre', 10, 31, 110, 46, preto, { entrelinha: 1.06, espacamento: -0.05, peso: 500 }),
      t('Todos os trimestres superaram o ano anterior. O quarto fechou em R$ 1,53 milhão, o maior valor da série.', 138, 34, 62, 12.5, cinza, { entrelinha: 1.5 }),
      caixa(nevoa, 8, 70, 194, 104, 22),
      R(`antes <- c(0.92,1.05,1.14,1.29)
agora <- c(1.08,1.22,1.37,1.53)
nome <- c("1º trimestre","2º trimestre","3º trimestre","4º trimestre")
# desenho
receita <- rbind(antes,agora)
par(bg="#dde1db",mar=c(2.6,.2,1.6,.2))
x <- barplot(receita,beside=TRUE,col=c("#a9b2a8","#121413"),border=NA,axes=FALSE,
  space=c(.08,.7),ylim=c(0,max(receita)*1.06))
text(x,receita+.045*max(receita),format(receita,decimal.mark=","),cex=1.05,font=rep(1:2,4),col="#121413",xpd=NA)
mtext(nome,side=1,line=.9,at=colMeans(x),cex=.95,col="#3c423d")`, 15, 84, 180, 86),
      em(peca('legenda', '<p><i class="a"></i>{{antes}}<i class="b"></i>{{agora}}<span>{{unidade}}</span></p>',
        `p {margin: 0; display: flex; align-items: center; gap: 7px; font: 500 12px/1.2 Inter, sans-serif; color: ${preto};} i {width: 11px; height: 11px; border-radius: 50%;} .a {background: ${salvia};} .b {background: ${preto}; margin-left: 14px;} span {margin-left: auto; font-weight: 400; color: ${cinza};}`,
        { antes: '2024', agora: '2025', unidade: 'em milhões de reais' }), 16, 76.5, 178),
      caixa(preto, 8, 178, 78, 78, 22),
      R(`parte <- c(46,31,23)
maior <- "reformas"
# desenho
par(bg="#121413",mar=rep(0,4))
plot.new()
plot.window(c(-1.1,1.1),c(-1.1,1.1),asp=1)
fim <- cumsum(parte)/100
ini <- c(0,head(fim,-1))
for(i in 1:3){
  a <- pi/2-2*pi*seq(ini[i]+.006,fim[i]-.006,length.out=120)
  polygon(c(cos(a),.66*cos(rev(a))),c(sin(a),.66*sin(rev(a))),col=c("#eef0ec","#a9b2a8","#4c534d")[i],border=NA)
}
text(0,.08,paste0(parte[1],"%"),col="#eef0ec",cex=2.3)
text(0,-.22,maior,col="#b9c0b7",cex=.95)`, 17, 185, 60, 64),
      t('De onde veio a receita', 96, 180, 104, 21, preto, { espacamento: -0.035, peso: 500, entrelinha: 1.2 }),
      tabela([['Tipo', 'Obras', 'Receita', 'Parte'], ['Reformas', '21', 'R$ 2,39 mi', '46%'], ['Casas', '9', 'R$ 1,61 mi', '31%'], ['Comercial', '7', 'R$ 1,20 mi', '23%'], ['Total', '37', 'R$ 5,20 mi', '100%']], 96, 192, 104, preto, 12.5),
      ...[['98%', 'das obras no prazo'], ['74 dias', 'até a licença'], ['4,8', 'nota dos clientes'], ['0', 'acidentes graves']].flatMap(([v, l], i) =>
        [fio(preto, 10 + i * 48.6, 264, 44), t(v!, 10 + i * 48.6, 266.5, 46, 25, preto, { espacamento: -0.04, peso: 500, entrelinha: 1.2 }), t(l!, 10 + i * 48.6, 276, 44, 11.5, cinza)]),
    ],
    [
      caixa(salvia, 0, 0, 210, 297),
      ...topo('Próximo ano', '4').map((b) => b.estilo?.cor === cinza ? { ...b, estilo: { ...b.estilo, cor: preto } } : b),
      t('O plano', 9, 34, 130, 96, preto, { entrelinha: 1.02, espacamento: -0.06, peso: 400 }),
      t('para 2026', 9, 59, 150, 96, preto, { entrelinha: 1.02, espacamento: -0.06, peso: 400 }),
      ...[['01', 'Janeiro a março', 'Contratar a equipe de elétrica e fechar os contratos de aço.'], ['02', 'Abril a junho', 'Abrir o segundo canteiro na zona norte.'], ['03', 'Julho a setembro', 'Levar a visita semanal para um painel aberto ao cliente.'], ['04', 'Outubro a dezembro', 'Chegar a R$ 6 milhões e revisar as metas.']].flatMap(([n, q, d], i) => {
        const y = 100 + i * 19;
        return [fio(preto, 10, y, 190), t(n!, 10, y + 4, 20, 25, preto, { entrelinha: 1.1, espacamento: -0.04 }), t(q!, 44, y + 4.6, 50, 14, preto, { peso: 600 }), t(d!, 104, y + 4.6, 94, 14, preto)];
      }),
      foto('varandas-onda', 8, 181, 194, 108, 'Varandas onduladas de um prédio', 22),
      caixa(papel, 14, 243, 74, 40, 18),
      t('Vamos conversar?', 20, 249, 62, 21, preto, { espacamento: -0.035, peso: 500, entrelinha: 1.2 }),
      t('contato@exemplo.com\n(00) 0000-0000', 20, 263, 62, 12.5, cinza),
    ],
  ],
});
