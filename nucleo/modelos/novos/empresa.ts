import { ICONES, R, TITULO, caixa, fio, foto, icone, letrado, novo } from './base';

const papel = '#0c0607', tinta = '#f7f1ee', vermelho = '#db131a', cartao = '#1e1213', fraco = '#b9a5a3';
const t = letrado('Inter');
const pe = (n: string, cor = tinta) => [t('Forja Fictícia', 12, 195, 60, 12.5, cor, { peso: 600 }), t('Apresentação da empresa', 110, 195, 80, 12.5, cor), t(n, 255, 195, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];

export const empresa = novo({
  chave: 'empresa',
  nome: 'Apresentação da empresa',
  descricao: 'Vermelho e preto, com um nó em 3D',
  grupo: 'Artísticos',
  para: 'apresentar quem é a empresa, o que faz e os números',
  cores: { papel, tinta, destaque: vermelho, cartao },
  paginas: ['Capa com o nó vermelho', 'Quem somos em uma frase', 'Cinco números com a história de cada um', 'O que fazemos e contato'],
  deitado: true,
  folhas: () => [
    [
      foto('no-vermelho', 0, 0, 297, 210, 'Nó vermelho brilhante sobre fundo escuro', 0),
      t('Forja', 7, 6, 200, 300, tinta, { peso: 500, entrelinha: 1, espacamento: -0.075 }),
      t('Peças de aço\npara máquinas\nque não param.', 12, 138, 110, 44, tinta, { peso: 500, entrelinha: 1.08, espacamento: -0.045 }), ...pe('2026'),
    ],
    [
      caixa(vermelho, 0, 0, 297, 210),
      t('Fazemos o que\nninguém vê e todo\nmundo usa.', 10.5, 12, 284, 112, tinta, TITULO),
      fio(tinta, 12, 138, 273), t('O elevador do prédio, a esteira do mercado e a colheitadeira rodam com peças que saem do nosso galpão.', 12, 145, 118, 20, tinta, { peso: 500, entrelinha: 1.4, espacamento: -0.015 }), t('Começamos em 1987 com um torno usado. Hoje somos 212 pessoas e entregamos em nove estados. Dados fictícios.', 152, 145, 108, 16, tinta, { entrelinha: 1.5 }), ...pe('2'),
    ],
    [
      caixa(papel, 0, 0, 297, 210), t('Em números', 10.5, 10, 200, 96, tinta, TITULO), t('Cada risco vale um ano, de 2016 a 2025. O último está em vermelho.', 214, 16, 70, 14, fraco),
      R(`pessoas <- c(96,104,112,121,118,134,152,171,190,212)
pecas <- c(41,46,52,58,49,66,78,91,104,118)
defeitos <- c(38,35,31,27,26,21,17,14,11,9)
receita <- c(18,20,23,26,22,31,39,47,55,64)
energia <- c(100,98,97,92,88,81,74,66,59,51)
# desenho
par(bg="${papel}",mar=rep(0,4),xaxs="i",yaxs="i")
M <- list(pessoas,pecas,defeitos,receita,energia); nome <- c("pessoas na equipe","mil peças por mês","defeitos por milhão","milhões de reais\\nde receita","de energia por peça,\\ncom 2016 = 100")
plot.new(); plot.window(c(-1,274),c(0,130))
for(i in 1:5){
  x0 <- (i-1)*55.4; v <- M[[i]]; n <- length(v); x <- x0+(1:n-1)*51.4/(n-1)
  segments(x,46,x,46+v/max(v)*80,lwd=5,lend=0,col=c(rep("#5a4446",n-1),"${vermelho}"))
  segments(x0-.6,38,x0+52,38,col="#3a2628")
  text(x0-1,22,v[n],adj=c(0,.5),cex=4.4,col="${tinta}"); text(x0-.4,9,nome[i],adj=c(0,.5),cex=1.05,col="${fraco}")
}`, 12, 52, 273, 130), ...pe('3'),
    ],
    [
      caixa(papel, 0, 0, 297, 210),
      ...([['Usinar', 'Eixos, pinos e engrenagens de até 400 kg', ICONES.alvo], ['Tratar', 'Têmpera e pintura no mesmo galpão', ICONES.asterisco], ['Medir', 'Cada peça sai com laudo e número próprio', ICONES.certo], ['Repor', 'Estoque reservado e entrega em 48 horas', ICONES.volta]] as const).flatMap(([a, b, c], i) => { const x = 8 + (i % 2) * 73.5, y = 8 + Math.floor(i / 2) * 91, f = i === 0; return [caixa(f ? vermelho : cartao, x, y, 70.5, 88, 24), icone(c, x + 6.5, y + 7, 12, tinta), t(a, x + 6.5, y + 42, 60, 42, tinta, { peso: 500, espacamento: -0.045, entrelinha: 1.1 }), t(b, x + 7, y + 60, 54, 14.5, f ? tinta : fraco)]; }),
      foto('no-vermelho', 155, 8, 134, 100, 'Nó vermelho brilhante sobre fundo escuro', 24), caixa(tinta, 155, 111, 134, 76, 24),
      t('Tem uma máquina\nparada?', 163, 118, 120, 52, papel, { peso: 500, espacamento: -0.05, entrelinha: 1.05 }), t('Mande a foto da peça. Respondemos no mesmo dia.', 164, 151, 76, 15, papel), t('contato@exemplo.com', 164, 172, 70, 14.5, vermelho, { peso: 600 }), icone(ICONES.seta, 270, 170, 11, papel), ...pe('4'),
    ],
  ],
});
