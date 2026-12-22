import { edicao, forma, grafico, em, linha, manchete, modelo, tabelaDe } from './comum';

const papel = '#fff4dc',
  telha = '#942e19';
export const proposta = modelo('proposta', 'Proposta comercial', 'Escopo, prazos e investimento', 'Profissionais', () =>
  edicao(
    'Mapa da feira',
    [
      forma(papel),
      linha('PROPOSTA COMERCIAL    /    Nº 08', 16, telha, 18),
      manchete('Mapa da feira', 78, telha, 46),
      linha('Sinalização para o mercado de bairro', 23, telha, 82),
      ...[0, 1, 2, 3].flatMap((i) => [
        forma(i % 2 ? telha : '#f99953', 18 + 44 * i, 123, 42, 42, true),
        forma(i % 2 ? telha : '#f99953', 18 + 44 * i, 144, 42, 68),
        forma(papel, 25 + 44 * i, 178, 28, 28, true),
        forma(papel, 25 + 44 * i, 192, 28, 26),
      ]),
      linha('Seis semanas de trabalho', 29, telha, 240),
      linha('Orçamento fictício    /    Válido até 30 de abril de 2026', 16, telha, 263),
    ],
    [
      linha('01    /    CONTEXTO E ESCOPO', 15, telha, 18),
      linha('Da visita ao arquivo final', 42, telha, 30, 18, 174, { negrito: true }),
      linha(
        'A feira cresceu, e quem chega pela rua de trás não encontra a entrada. Vamos mapear as 36 bancas e criar uma sinalização que funcione de longe e de perto.',
        21, telha, 54, 18, 165, { entrelinha: 1.45 },
      ),
      ...(
        [
          ['1', 'mapa geral', 'Todas as 36 bancas, por tipo de produto'],
          ['6', 'placas', 'Duas de entrada e quatro de direção'],
          ['2', 'revisões', 'Uma no desenho e outra na versão final'],
        ] as const
      ).flatMap(([n, t, d], i) => [
        forma(i === 1 ? telha : papel, 18 + i * 59, 98, 56, 78),
        manchete(n, 86, i === 1 ? papel : telha, 101, 22 + i * 59, 44),
        linha(t, 23, i === 1 ? papel : telha, 130, 24 + i * 59, 46, { negrito: true }),
        linha(d, 17, i === 1 ? papel : telha, 144, 24 + i * 59, 45),
      ]),
      linha('Incluído', 25, telha, 194, 18, 80, { negrito: true }),
      linha('Visita e contagem das bancas\nDesenho do mapa e das placas\nArquivos prontos para a gráfica', 19, telha, 207, 18, 82, { entrelinha: 1.7 }),
      linha('Por conta da feira', 25, telha, 194, 110, 82, { negrito: true }),
      linha('Impressão das placas\nMontagem no local\nAutorização da prefeitura', 19, telha, 207, 110, 82, { entrelinha: 1.7 }),
      linha('Proposta nº 08    /    2', 15, telha, 276),
    ],
    [
      linha('02    /    CRONOGRAMA', 15, telha, 18),
      linha('Seis semanas, três etapas', 42, telha, 30, 18, 174, { negrito: true }),
      grafico(cronograma, 18, 58, 174, 96),
      ...(
        [
          ['Semana 1', 'Visita', 'Medimos os corredores e fotografamos as entradas em um dia de feira.'],
          ['Semanas 2 a 4', 'Desenho', 'Você recebe o mapa no fim da semana 3 e as placas no fim da semana 4.'],
          ['Semanas 5 e 6', 'Revisão', 'Ajustamos o que você marcar e entregamos os arquivos finais.'],
        ] as const
      ).flatMap(([q, t, d], i) => [
        forma(telha, 18, 168 + i * 34, 174, 0.4),
        linha(q, 18, telha, 175 + i * 34, 18, 46),
        linha(t, 27, telha, 172 + i * 34, 68, 124, { negrito: true }),
        linha(d, 18, telha, 186 + i * 34, 68, 122),
      ]),
      linha('Proposta nº 08    /    3', 15, telha, 276),
    ],
    [
      forma(papel, 0, 0, 210, 160),
      linha('03    /    INVESTIMENTO', 15, telha, 18),
      manchete('R$ 5.000', 92, telha, 28, 16, 176),
      em(
        tabelaDe(
          [
            ['Etapa', 'Parte do total', 'Valor'],
            ['Visita', '24%', 'R$ 1.200'],
            ['Desenho', '60%', 'R$ 3.000'],
            ['Revisão e entrega', '16%', 'R$ 800'],
            ['Total', '100%', 'R$ 5.000'],
          ],
          telha, 19,
        ),
        18, 64, 174,
      ),
      grafico(partes, 18, 128, 174, 20),
      linha('Pagamento', 25, telha, 172, 18, 80, { negrito: true }),
      linha('R$ 2.000 na aprovação (40%)\nR$ 3.000 na entrega final (60%)', 18, telha, 185, 18, 82, { entrelinha: 1.6 }),
      linha('Validade', 25, telha, 172, 110, 82, { negrito: true }),
      linha('O valor vale até 30 de abril de 2026. Uma terceira revisão é cobrada à parte.', 18, telha, 185, 110, 82, { entrelinha: 1.6 }),
      linha('Aceite', 25, telha, 222, 18, 174, { negrito: true }),
      forma(telha, 18, 255, 82, 0.4),
      forma(telha, 110, 255, 82, 0.4),
      linha('Nome e assinatura', 16, telha, 258, 18, 82),
      linha('Data', 16, telha, 258, 110, 82),
      linha('Proposta nº 08    /    4', 15, telha, 276),
    ],
  ),
);

const cronograma = `par(bg="white", mar=rep(0,4))
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-2,6.6),ylim=c(.4,4.6))
text(1:6,4,1:6,col="#942e19",font=2)
text(-2,3:1,c("Visita","Desenho","Revisão"),adj=0,col="#942e19")
for(i in 1:3) rect(1:6-.46,i-.31,1:6+.46,i+.31,col="#fff4dc",border=NA)
rect(c(.54,1.54,4.54),3:1-.31,c(1.46,4.46,6.46),3:1+.31,col=c("#f99953","#942e19","#f99953"),border=NA)`;
const partes = `par(bg="#fff4dc",mar=rep(0,4),xaxs="i")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(0,100),ylim=c(0,1))
rect(c(0,24,84),.1,c(24,84,100),.9,col=c("#f99953","#942e19","#f99953"),border="#fff4dc",lwd=4)
text(c(12,54,92),.5,c("Visita","Desenho","Entrega"),font=2,cex=2,col=c("#5c1a0c","white","#5c1a0c"))`;
