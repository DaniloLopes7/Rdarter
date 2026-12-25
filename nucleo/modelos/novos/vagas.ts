import { R, caixa, em, fio, foto, letrado, novo, peca, tabela, type Estilo } from './base';

const creme = '#f0eae2', tinta = '#191817', areia = '#cfc6bb', laranja = '#e88b2e', cinza = '#625c55';
const d = letrado('Oswald'), t = letrado('Inter');
const grito = (v: string, x: number, y: number, w: number, tam: number, cor = tinta, e: Estilo = {}) => d(v, x, y, w, tam, cor, { peso: 700, entrelinha: 1.3, espacamento: -0.025, ...e });
const nota = (v: string, x: number, y: number, w: number, cor = tinta, e: Estilo = {}) => t(v, x, y, w, 11.5, cor, { entrelinha: 1.5, ...e });
const bola = (n: string, x: number, y: number, cor = tinta) => em(peca('bola', '<b>{{n}}</b>', `b {display: grid; place-items: center; width: 100%; aspect-ratio: 1; border: 1.2px solid ${cor}; border-radius: 50%; font: 700 25px/1 Oswald, sans-serif; color: ${cor};}`, { n }), x, y, 14, 14);
const cabeca = (a: string, b: string, n: string, cor = tinta) => [nota(a, 10, 8, 60, cor), nota(b, 85, 8, 50, cor), nota(n, 170, 8, 30, cor, { alinhamento: 'right' }), fio(cor, 10, 15.4, 190, 0.3)];

export const vagas = novo({
  chave: 'vagas',
  nome: 'Vagas vazias',
  descricao: 'Pesquisa de campo com letra gigante',
  grupo: 'Artísticos',
  para: 'contar uma pesquisa de campo com uma conclusão forte',
  cores: { papel: creme, tinta, destaque: laranja, cartao: areia },
  paginas: ['Capa com a conclusão', 'Como foi feito, em 4 etapas', 'Gráfico hora a hora e tabelas', 'Recomendação e próximos passos'],
  folhas: () => [
    [
      caixa(creme, 0, 0, 210, 297),
      ...cabeca('Pesquisa urbana', 'Relatório de campo', '2026').slice(0, 3),
      grito('VAGAS', 8.2, 1.4, 201, 266),
      grito('VAZIAS', 8.2, 60.4, 201, 266),
      nota('Contagem de hora em hora, por duas semanas.', 10, 146, 92, tinta, { peso: 600 }),
      nota('Mesmo no pico, uma em cada três vagas ficou livre.', 116, 146, 84, cinza, { alinhamento: 'right' }),
      foto('garagem-seta', 0, 157, 210, 140, 'Pessoa de capuz ao lado de uma seta laranja na parede de uma garagem'),
      caixa(tinta, 10, 271, 94, 16),
      grito('12 GARAGENS, 14 DIAS', 14, 272.6, 90, 31, creme, { espacamento: 0 }),
    ],
    [
      caixa(tinta, 0, 0, 210, 297),
      ...cabeca('Vagas vazias', 'O estudo', '2', creme),
      grito('COMO FOI', 8.4, 12.5, 200, 156, creme),
      foto('garagem-coluna', 10, 80, 74, 116, 'Silhueta de uma pessoa encostada em uma coluna de garagem'),
      t('A prefeitura pretende abrir mais três garagens no centro. Antes de construir, fomos medir as que já existem. Sobra espaço em todas elas, inclusive na hora mais cheia do dia.', 94, 80, 104, 18, creme, { entrelinha: 1.5 }),
      fio(creme, 94, 128, 106, 0.3),
      ...[['31%', 'vazias às 11h, no pico'], ['3.840', 'vagas contadas'], ['12', 'garagens']].flatMap(([n, l], i) => { const x = [94, 131, 172][i]!; return [grito(n!, x - 0.6, 131.4, 38, 56, i ? creme : laranja), nota(l!, x, 153, 34, areia)]; }),
      fio(creme, 94, 170, 106, 0.3),
      nota('Dados fictícios. Troque os números nos gráficos e nas tabelas da página seguinte.', 94, 175, 80, areia),
      fio(creme, 10, 209, 190, 0.3),
      ...[['1', '2 a 4 de março', 'Escolha', 'Mapa', 'Sorteamos três garagens em cada uma das quatro regiões.'], ['2', '9 a 22 de março', 'Contagem', 'Campo', 'Uma dupla por garagem anotou os carros das 6h às 22h.'], ['3', '23 a 27 de março', 'Conferência', 'Catraca', 'Comparamos a contagem com o registro de entrada.'], ['4', 'Abril', 'Análise', 'R', 'Calculamos a ocupação média por hora e por região.']].flatMap(([n, q, etapa, onde, o], i) => {
        const x = 10 + i * 48.6;
        return [bola(n!, x, 216, creme), nota(q!, x, 236, 44, laranja), grito(etapa!.toUpperCase(), x, 241, 46, 20, creme, { espacamento: 0, peso: 600 }), nota(onde!, x, 250.6, 44, creme, { peso: 600 }), nota(o!, x, 258, 42, areia)];
      }),
    ],
    [
      caixa(creme, 0, 0, 210, 297),
      ...cabeca('Vagas vazias', 'Resultados', '3'),
      grito('HORA', 7.5, 9, 120, 196),
      grito('A HORA', 7.5, 52, 200, 196),
      nota('Parte das vagas ocupada em cada hora, na média das 12 garagens. A garagem enche até as 11h e nunca passa de 69%.', 132, 25, 67, tinta),
      R(`ocupada <- c(12,21,38,54,64,69,66,61,63,65,62,55,43,31,22,16,11)
hora <- 6:22
# desenho
n <- length(ocupada)
pico <- which.max(ocupada)
par(bg="#f0eae2",mar=c(2,.1,.2,.1),xaxs="i",yaxs="i")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,n),ylim=c(0,100))
rect(1:n-.95,0,1:n-.05,100,col="#ded5ca",border=NA)
cor <- ifelse(seq_along(ocupada)==pico,"#e88b2e","#191817")
rect(1:n-.95,0,1:n-.05,ocupada,col=cor,border=NA)
text(1:n-.5,ocupada+5,paste0(ocupada,"%"),font=2,cex=.98,col="#191817")
mtext(paste0(hora,"h"),side=1,line=.5,at=1:n-.5,font=2,cex=.95,col="#191817")`, 10, 112, 190, 98),
      grito('POR REGIÃO', 9.4, 213, 90, 40),
      tabela([['Região', 'Vagas', 'Às 11h'], ['Centro', '1.620', '82%'], ['Zona norte', '980', '64%'], ['Zona sul', '760', '58%'], ['Estação', '480', '53%']], 10, 231, 90, tinta, 12.5),
      grito('POR TIPO', 109.4, 213, 90, 40),
      tabela([['Tipo', 'Vagas', 'Às 11h'], ['Coberta', '2.300', '74%'], ['Aberta', '1.540', '62%'], ['Todas', '3.840', '69%']], 110, 231, 90, tinta, 12.5),
    ],
    [
      caixa(tinta, 0, 0, 210, 297),
      foto('escada-triangulo', 0, 0, 210, 132, 'Escada triangular vista de baixo'),
      caixa(laranja, 158, 90, 42, 42),
      nota('Nova contagem em agosto de 2026', 163, 95, 32, tinta, { peso: 600 }),
      grito('MENOS', 7.4, 119, 200, 258, creme),
      grito('OBRA.', 7.4, 177, 200, 258, creme),
      fio(creme, 10, 266, 190, 0.3),
      nota('Sinalize as vagas livres na rua.', 10, 270, 56, creme, { peso: 600 }), nota('Cobre menos fora do pico.', 78, 270, 52, creme, { peso: 600 }), nota('Meça de novo antes de construir.', 142, 270, 58, creme, { peso: 600, alinhamento: 'right' }),
      nota('pesquisa@exemplo.com', 10, 280, 90, areia),
    ],
  ],
});
