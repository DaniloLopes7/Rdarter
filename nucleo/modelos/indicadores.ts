import { edicao, em, forma, grafico, linha, modelo, tabelaDe } from './comum';

const azul = '#123c85',
  tinta = '#172943',
  claro = '#cfdff8';
const cabeca = (titulo: string, detalhe: string) => [
  forma(azul, 0, 0, 297, 30),
  linha(titulo, 32, '#ffffff', 9, 14, 160, { negrito: true }),
  linha(detalhe, 15, claro, 12, 160, 123, { alinhamento: 'right' }),
];
const horarios = `par(bg="white",mar=rep(0,4))
m <- rbind(c(1080,540,1260,720),c(600,660,600,540),c(480,720,780,420),c(240,480,300,180))
cor <- colorRampPalette(c("#e6effb","#7fa6e2","#123c85"))(100)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-.75,5.1),ylim=c(-.1,4.7),xaxs="i",yaxs="i")
for(i in 1:4) for(j in 1:4){
  v <- m[i,j]
  rect(j-1,4-i,j-.04,4.95-i,col=cor[round(1+99*(v-180)/1080)],border=NA)
  text(j-.52,4.48-i,format(v,big.mark=".",decimal.mark=","),font=2,cex=1.4,col=if(v>1000) "white" else "#172943")
}
text(-.7,3.48:.48,c("Cais","Praça","Parque","Feira"),adj=0,cex=1.25,col="#172943")
text(1:4-.52,4.25,c("6h às 10h","10h às 14h","14h às 18h","18h às 22h"),cex=1.15,col="#172943")
text(4.55,4.25,"Total",cex=1.15,font=2,col="#123c85")
text(4.55,3.48:.48,format(rowSums(m),big.mark=".",decimal.mark=","),cex=1.3,font=2,col="#123c85")`;
const anos = `par(bg="white",mar=c(2.2,2.4,1,3.4),las=1,mgp=c(2,.6,0),cex.axis=1.1,col.axis="#172943")
a <- c(5.9,6.1,6.4,6.9,7.5,8)
b <- c(6.8,7.2,7.05,8.2,8.9,9.6)
plot(0,type="n",xlim=c(1,6),ylim=c(5,10),axes=FALSE,ann=FALSE)
abline(h=5:10,col="#e6ecf5")
axis(1,1:6,c("Jan","Fev","Mar","Abr","Mai","Jun"),lwd=0)
axis(2,5:10,lwd=0)
polygon(c(1:6,6:1),c(b,rev(a)),col="#e2edff",border=NA)
lines(a,lwd=3,lty=2,col="#5f7696")
lines(b,lwd=5,col="#123c85")
points(6,9.6,pch=16,cex=1.6,col="#123c85")
text(6.12,c(9.6,8),c("2026","2025"),adj=0,xpd=NA,font=2,cex=1.2,col=c("#123c85","#5f7696"))`;

export const indicadores = modelo(
  'indicadores',
  'Painel de indicadores',
  'Visão geral, estações e metas',
  'Profissionais',
  () => {
    const p = edicao('Rede de bicicletas', [
      forma(azul, 0, 0, 297, 66),
      linha('Rede de bicicletas', 32, '#ffffff', 10, 14, 160, { negrito: true }),
      linha('Junho de 2026, dados fictícios', 15, claro, 13, 185, 98, { alinhamento: 'right' }),
      ...['9.600', '320', '18 min', '96%'].flatMap((v, i) => [
        linha(v, 44, '#ffffff', 28.5, 14 + i * 68, 62, { negrito: true }),
        linha(['Viagens', 'Média diária', 'Tempo médio', 'Frota ativa'][i]!, 15, claro, 47, 14 + i * 68, 62),
      ]),
      linha('Viagens por mês', 20, tinta, 71, 14, 141, { negrito: true }),
      linha('Estações em junho', 20, tinta, 71, 169, 114, { negrito: true }),
      grafico(
        `par(bg="white",mar=rep(0,4))
v <- c(6800,7200,7050,8200,8900,9600)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(.6,6.4),ylim=c(5400,10400))
polygon(c(1,1:6,6),c(6100,v,6100),col="#e2edff",border=NA)
lines(v,col="#123c85",lwd=3)
points(v,pch=16,col="#123c85")
text(1:6,v+440,format(v,big.mark=".",decimal.mark=","),col="#172943",font=2)
text(1:6,5660,c("Jan","Fev","Mar","Abr","Mai","Jun"),col="#172943")`,
        14,
        88,
        141,
        64,
      ),
      em(
        tabelaDe(
          [
            ['Estação', 'Viagens', 'Minutos¹'],
            ['Cais', '3.600', '16'],
            ['Praça', '2.400', '18'],
            ['Parque', '2.400', '20'],
            ['Feira', '1.200', '20'],
          ],
          tinta,
        ),
        169,
        88,
        114,
      ),
      linha('¹ Média por viagem.', 13, tinta, 145, 169, 114),
      forma(azul, 14, 164, 269, 0.5),
      linha('Atenção ao Cais', 20, azul, 171, 14, 65, { negrito: true }),
      linha(
        'A estação concentra 37,5% das viagens. Em julho, teste uma reposição extra às 17h e registre quantas vezes faltaram bicicletas.',
        17,
        tinta,
        174,
        85,
        198,
      ),
    ], [
      ...cabeca('Estações', 'Quando cada uma enche'),
      linha('Viagens por estação e horário', 20, tinta, 38, 14, 170, { negrito: true }),
      grafico(horarios, 14, 50, 178, 104),
      linha('O que os horários mostram', 20, tinta, 38, 206, 77, { negrito: true }),
      ...[
        'O Cais enche no fim da tarde. São 1.260 viagens entre 14h e 18h.',
        'A Feira inverte o padrão e tem o pico das 10h às 14h.',
        'A Praça é a mais estável. Pode servir de reserva para as outras.',
      ].flatMap((t, i) => [forma('#c6d5ee', 206, 51 + i * 34.5, 77, 0.3), linha(t, 17, tinta, 55 + i * 34.5, 206, 77, { entrelinha: 1.45 })]),
      forma(azul, 14, 164, 269, 0.5),
      linha('Remanejar às 13h', 20, azul, 171, 14, 65, { negrito: true }),
      linha(
        'Leve bicicletas da Feira para o Cais logo depois do almoço. A Feira já passou do pico, e o Cais ainda vai encher.',
        17, tinta, 174, 85, 198,
      ),
    ], [
      ...cabeca('Tendência e metas', 'Primeiro semestre'),
      linha('Viagens por mês, em milhares', 20, tinta, 38, 14, 150, { negrito: true }),
      grafico(anos, 14, 50, 150, 100),
      linha('Metas de junho', 20, tinta, 38, 180, 103, { negrito: true }),
      em(
        tabelaDe(
          [
            ['Indicador', 'Meta', 'Junho', 'Situação'],
            ['Viagens', '9.500', '9.600', 'Atingida'],
            ['Tempo', '20 min', '18 min', 'Atingida'],
            ['Frota', '97%', '96%', 'Quase'],
            ['Estações', '5', '4', 'Em obra'],
          ],
          tinta, 15,
        ),
        180, 50, 103,
      ),
      linha('+17%', 48, azul, 114, 180, 50, { negrito: true }),
      linha('em relação a 2025', 16, tinta, 135, 180, 50),
      linha('47.750', 48, azul, 114, 233, 52, { negrito: true }),
      linha('viagens em seis meses', 16, tinta, 135, 233, 50),
      forma(azul, 14, 164, 269, 0.5),
      linha('Meta de julho', 20, azul, 171, 14, 65, { negrito: true }),
      linha('Chegar a 10.000 viagens e devolver três bicicletas da oficina para a frota.', 17, tinta, 174, 85, 198),
    ]);
    p.pagina.orientacao = 'paisagem';
    return p;
  },
  'IBM Plex Sans',
);
