import { edicao, forma, letreiro, grafico, linha, manchete, modelo } from './comum';

const sol = '#ffcf38',
  preto = '#201b13';
const semana = `par(bg="white",mar=rep(0,4))
v <- c(1020,1133,1098,1160,1284,1510,760)
n <- c("Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo")
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-380,1700),ylim=c(.5,7.5))
y <- 7:1
segments(0,y,v,y,col="#201b13",lwd=2)
points(v,y,pch=16,cex=4.6,col=ifelse(v==1510,"#ffcf38","#201b13"))
text(-380,y,n,adj=0,cex=1.25,font=ifelse(v==1510,2,1),col="#201b13")
text(v+65,y,format(v,big.mark=".",decimal.mark=",",trim=TRUE),adj=0,cex=1.25,font=2,col="#201b13")`;

export const revista = modelo('revista', 'Revista de dados', 'Capa, matérias e contracapa', 'Artísticos', () =>
  edicao(
    'Pulso urbano',
    [
      forma(sol),
      linha('CIDADES    /    EDIÇÃO 03', 15, preto, 14, 18, 90),
      linha('DADOS FICTÍCIOS', 15, preto, 14, 110, 82, { alinhamento: 'right' }),
      manchete('Pulso', 182, preto, 26),
      ...Array.from({ length: 17 }, (_, i) =>
        forma(preto, 18 + i * 10, 129 + Math.round(26 * Math.cos(i * 0.39)), 6, 70),
      ),
      linha('Quando a rua acorda', 44, preto, 238, 18, 174, { negrito: true }),
      linha('Doze horas a pé no centro   /   p. 3', 19, preto, 263),
    ],
    [
      linha('PULSO    /    02', 14, preto, 16, 18, 70),
      linha('NESTA EDIÇÃO', 14, preto, 16, 90, 102, { alinhamento: 'right' }),
      ...(
        [
          ['3', 'Hora do almoço', 'Doze horas de passos em uma praça'],
          ['4', 'Sala de jantar', 'O que muda entre o meio-dia e as duas'],
          ['5', 'O sábado vence', 'Sete dias de contagem no mesmo lugar'],
        ] as const
      ).flatMap(([p, t, d], i) => [
        forma(preto, 18, 34 + i * 38, 174, i ? 0.4 : 1.2),
        manchete(p, 88, preto, 37 + i * 38, 18, 30),
        linha(t, 34, preto, 41 + i * 38, 56, 136, { negrito: true }),
        linha(d, 19, preto, 55 + i * 38, 56, 136),
      ]),
      forma(sol, 0, 156, 210, 141),
      linha('Carta da edição', 34, preto, 170, 18, 174, { negrito: true }),
      linha(
        'Uma rua tem horário. Acorda com quem abre a padaria, enche na hora do almoço e respira às três da tarde. Passamos uma semana sentados no mesmo banco, com um contador na mão.',
        20, preto, 190, 18, 82, { entrelinha: 1.45 },
      ),
      linha(
        'Não perguntamos nomes nem destinos. Contamos passos e anotamos a hora. O que apareceu foi um desenho que se repete todos os dias e que muda por completo no sábado.',
        20, preto, 190, 110, 82, { entrelinha: 1.45 },
      ),
      linha('A redação', 20, preto, 258, 110, 82, { italico: true }),
    ],
    [
      linha('PULSO    /    03', 14, preto, 16, 18, 70),
      linha('CONTAGEM DE PEDESTRES', 14, preto, 16, 90, 102, { alinhamento: 'right' }),
      manchete('Hora do almoço', 72, preto, 38),
      linha('Pessoas por hora na passagem da praça', 19, preto, 70),
      grafico(
        `par(bg="white",mar=rep(0,4))
v <- c(24,51,88,60,72,110,180,156,98,80,90,124)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(.3,12.7),ylim=c(-20,207))
rect(1:12-.39,0,1:12+.39,v,col=ifelse(v>=150,"#ffcf38","#201b13"),border=NA)
text(1:12,v+10,v,col="#201b13",font=2,cex=.9)
text(1:12,-11,paste0(6:17,"h"),col="#201b13",cex=.85)`,
        10,
        92,
        190,
        134,
      ),
      linha(
        'Cada barra reúne as passagens em uma hora, a partir do horário indicado. Contagem simulada de um dia útil.',
        17,
        preto,
        246,
      ),
    ],
    [
      forma(preto),
      linha('PULSO    /    04', 14, sol, 16),
      letreiro(
        '“Ao meio-dia, a praça vira uma sala de jantar.”',
        17,
        38,
        176,
        'font:italic 100px/1.02 "Playfair Display",serif;letter-spacing:-.04em;color:#ffcf38;padding:6px;',
      ),
      linha('Diário de rua   /   relato fictício', 16, '#ffffff', 184),
      forma(sol, 18, 201, 174, 0.5),
      linha(
        'Entre o meio-dia e as duas, contamos 336 passagens. É quase o dobro do movimento das duas horas anteriores.',
        21,
        '#ffffff',
        214,
      ),
      linha(
        'São passagens, e não pessoas distintas. Quem cruza a praça para almoçar e volta pelo mesmo caminho entra duas vezes na conta.',
        19,
        '#ffffff',
        250,
      ),
    ],
    [
      linha('PULSO    /    05', 14, preto, 16, 18, 70),
      linha('A SEMANA INTEIRA', 14, preto, 16, 90, 102, { alinhamento: 'right' }),
      manchete('O sábado vence', 72, preto, 28),
      linha(
        'A feira ocupa a praça no sábado e leva 1.510 passagens. No domingo, sem comércio, o movimento cai à metade.',
        20, preto, 58, 18, 150, { entrelinha: 1.45 },
      ),
      grafico(semana, 18, 88, 174, 128),
      forma(preto, 18, 226, 174, 0.4),
      linha('7.965', 48, preto, 232, 18, 70, { negrito: true }),
      linha('passagens em sete dias', 18, preto, 253, 18, 70),
      linha(
        'A terça-feira, com 1.133 passagens, é o dia detalhado na página 3. A média da semana ficou perto disso, em 1.138.',
        18, preto, 235, 100, 92, { entrelinha: 1.45 },
      ),
    ],
    [
      forma(preto),
      ...Array.from({ length: 17 }, (_, i) =>
        forma(sol, 18 + i * 10, 40 - Math.round(18 * Math.cos(i * 0.39)), 6, 70),
      ),
      manchete('Até a próxima rua.', 96, sol, 150, 18, 176),
      linha('Na edição 04, vamos contar quem espera o ônibus.', 23, '#ffffff', 224, 18, 174),
      forma(sol, 18, 258, 174, 0.5),
      linha('PULSO    /    CIDADES', 15, sol, 265, 18, 90),
      linha('REVISTA FICTÍCIA', 15, sol, 265, 110, 82, { alinhamento: 'right' }),
    ],
  ),
  'Work Sans',
);
