import { R, caixa, fio, foto, letrado, novo, tabela } from './base';

const papel = '#f2eadd', tinta = '#3a271b', terra = '#9d5733', cartao = '#e6d9c5', cinza = '#6f5b4a';
const s = letrado('Newsreader Display'), t = letrado('Hanken Grotesk');
const alto = (n: string, cor = tinta) => [t('Ateliê Varanda', 12, 11, 60, 12.5, cor, { peso: 600 }), t('Proposta de projeto', 82, 11, 60, 12.5, cor), t(n, 168, 11, 30, 12.5, cor, { alinhamento: 'right', peso: 600 })];

export const projeto = novo({
  chave: 'projeto',
  nome: 'Proposta de projeto',
  descricao: 'Bege, luz de janela e letra com serifa',
  grupo: 'Básicos',
  para: 'propor um projeto, uma reforma ou uma pesquisa, com prazo e custo',
  cores: { papel, tinta, destaque: terra, cartao },
  paginas: ['Capa com luz de janela', 'Por que fazer agora', 'Caminho do projeto em oito paradas', 'Custo, equipe e aceite'],
  folhas: () => [
    [
      caixa(papel, 0, 0, 210, 297), foto('luz-janela', 0, 0, 210, 196, 'Luz de uma janela na parede, com sombra de folhas', 0), ...alto('2026', papel).filter((_, i) => i !== 1),
      s('Uma praça para\na rua de baixo', 11, 203, 190, 104, tinta, { peso: 300, entrelinha: 0.98, espacamento: -0.035 }),
      fio(tinta, 12, 268, 186), t('Para a associação de moradores do Morro Azul', 12, 273, 90, 14, tinta), t('contato@exemplo.com', 138, 273, 60, 14, tinta, { alinhamento: 'right' }),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('2'),
      s('Por que agora', 11, 26, 190, 128, tinta, { peso: 300, entrelinha: 1, espacamento: -0.04 }),
      s('O terreno está vazio há nove anos. A prefeitura cedeu o uso até 2036, e as crianças já jogam bola ali.', 12, 74, 178, 40, terra, { peso: 300, entrelinha: 1.18, espacamento: -0.015 }),
      fio(tinta, 12, 128, 186),
      t('O problema', 12, 133, 50, 14, tinta, { peso: 600 }), t('Não há sombra nem banco num raio de um quilômetro. Quando chove, a terra desce e entope a boca de lobo da esquina. À noite, ninguém passa por lá.', 76, 133, 122, 17, tinta, { entrelinha: 1.5 }),
      fio(tinta, 12, 168, 186),
      t('A ideia', 12, 173, 50, 14, tinta, { peso: 600 }), t('Três platôs de pedra seguram a encosta e viram arquibancada. No meio, um piso liso para jogo e festa. Em volta, 24 árvores nativas e luz baixa.', 76, 173, 122, 17, tinta, { entrelinha: 1.5 }),
      caixa(cartao, 12, 212, 186, 66), ...([['1.180 m²', 'de área livre'], ['24', 'árvores nativas'], ['640', 'famílias a até dez minutos a pé']] as const).flatMap(([a, b], i) => [s(a, 19 + i * 60, 221, 58, 50, tinta, { peso: 300, espacamento: -0.03, entrelinha: 1.1 }), t(b, 19.5 + i * 60, 242, 46, 13.5, cinza)]),
      t('Dados fictícios', 19.5, 266, 60, 11.5, cinza),
    ],
    [
      caixa(tinta, 0, 0, 210, 297), ...alto('3', papel),
      s('O caminho', 11, 26, 190, 128, papel, { peso: 300, entrelinha: 1, espacamento: -0.04 }),
      R(`parada <- c("Conversa com\\nos vizinhos","Medição\\ndo terreno","Desenho","Aprovação\\nda prefeitura","Muros\\nde pedra","Piso e luz","Plantio","Festa de\\nabertura")
quando <- c("fev","mar","abr","mai","jul","set","out","nov")
# desenho
par(bg="${tinta}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new(); plot.window(c(0,186),c(196,0))
n <- length(parada); y <- seq(14,182,length.out=n); lado <- rep(c(1,-1),length.out=n)
z <- seq(1,n,length.out=700); px <- 93+17*cos((z-1)*pi); py <- approx(1:n,y,z)$y
lines(px,py,col="#6b4a35",lwd=26); lines(px,py,col="${terra}",lwd=2.5)
x <- 93+17*lado; points(x,y,pch=21,bg="${papel}",col="${papel}",cex=3); text(x,y,1:n,cex=1.05,font=2,col="${tinta}")
segments(x+lado*7,y,x+lado*20,y,col="#6b4a35",lwd=1.5)
for(i in 1:n) text(x[i]+lado[i]*23,y[i]-8.2,quando[i],adj=c(if(lado[i]>0) 0 else 1,.5),cex=1.05,col="#d99a74")
for(i in 1:n) text(x[i]+lado[i]*23,y[i]+3.2,parada[i],adj=c(if(lado[i]>0) 0 else 1,.5),cex=1.5,col="${papel}",family="serif")`, 12, 74, 186, 196),
      t('Dez meses, da primeira conversa à abertura.', 12, 277, 120, 14, '#d9c8b2'),
    ],
    [
      caixa(papel, 0, 0, 210, 297), ...alto('4'),
      s('Quanto custa', 11, 26, 190, 128, tinta, { peso: 300, entrelinha: 1, espacamento: -0.04 }),
      tabela([['Etapa', 'Meses', 'Valor'], ['Projeto e licenças', '4', 'R$ 38 mil'], ['Muros e drenagem', '2', 'R$ 142 mil'], ['Piso, bancos e luz', '2', 'R$ 96 mil'], ['Árvores e plantio', '1', 'R$ 24 mil'], ['Total', '9', 'R$ 300 mil']], 12, 74, 186, tinta, 17, 'Hanken Grotesk'),
      t('A festa de abertura é por conta da associação.', 12, 143, 120, 13, cinza),
      caixa(terra, 12, 154, 90, 72), s('R$ 23', 19, 160, 80, 100, papel, { peso: 300, espacamento: -0.04, entrelinha: 1.05 }), t('por família, por mês, durante dez meses. A outra metade vem do fundo de bairros.', 19.5, 193, 70, 15, papel),
      caixa(cartao, 105, 154, 93, 72), t('Quem faz', 112, 161, 70, 14, tinta, { peso: 600 }), t('Duas arquitetas, uma engenheira de solo, um mestre de obras e doze pessoas do bairro, contratadas por diária.', 112, 170, 78, 16, tinta, { entrelinha: 1.5 }),
      t('Aceite', 12, 236, 60, 14, tinta, { peso: 600 }), fio(tinta, 12, 266, 88), fio(tinta, 110, 266, 88), t('Pela associação, nome e data', 12, 269, 88, 13, cinza), t('Pelo Ateliê Varanda, nome e data', 110, 269, 88, 13, cinza),
    ],
  ],
});
