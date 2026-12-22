import { edicao, em, forma, grafico, linha, manchete, modelo, tabelaDe } from './comum';

const mar = '#073634',
  lima = '#cbf781';
const barras = `par(bg="#073634", mar=rep(0,4), xaxs="i", yaxs="i")
vendas <- c(80, 96, 120)
plot(0, type="n", xlim=c(0,4), ylim=c(-20,144), axes=FALSE, ann=FALSE)
rect(1:3-.44,0,1:3+.44,vendas,col=c("#35726b","#69ad94","#cbf781"),border=NA)
text(1:3,vendas+10,vendas,col="white",font=2,cex=1.4)
text(1:3,-10,c("Jan","Fev","Mar"),col="white")`;

const canais = `par(bg="white",mar=c(2.4,2.6,.6,9.5),las=1,cex.axis=1.15,mgp=c(2,.7,0),col.axis="#073634")
loja <- c(45,60,75)
parceiros <- c(35,36,45)
plot(0,type="n",xlim=c(1,3),ylim=c(20,82),axes=FALSE,ann=FALSE)
abline(h=c(20,40,60,80),col="#dcebe3")
axis(1,1:3,c("Jan","Fev","Mar"),lwd=0)
axis(2,c(20,40,60,80),lwd=0)
lines(loja,lwd=5,col="#073634")
lines(parceiros,lwd=5,col="#69ad94")
points(loja,pch=16,cex=1.7,col="#073634")
points(parceiros,pch=16,cex=1.7,col="#69ad94")
text(3.08,c(75,45),c("Loja virtual  75","Parceiros  45"),adj=0,xpd=NA,font=2,cex=1.15,col=c("#073634","#2f7a60"))`;
const meta = `par(bg="white",mar=rep(0,4))
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(-32,132),ylim=c(.4,3.6))
rect(0,2.68,75,3.32,col="#073634",border=NA)
rect(75,2.68,120,3.32,col="#69ad94",border=NA)
rect(0,1.68,80,2.32,col="#073634",border=NA)
rect(80,1.68,125,2.32,col="#69ad94",border=NA)
text(-32,3:2,c("Março","Abril, meta"),adj=0,cex=1.25,col="#073634")
text(c(37,97,40,102),c(3,3,2,2),c(75,45,80,45),col=c("white","#073634"),font=2,cex=1.35)
text(c(122,127),3:2,c(120,125),adj=0,font=2,cex=1.35,col="#073634")
text(c(0,42),1,c("Loja virtual","Parceiros"),adj=0,cex=1.2,font=2,col=c("#073634","#2f7a60"))`;

export const executivo = modelo(
  'executivo',
  'Relatório executivo',
  'Resumo, análise e plano',
  'Profissionais',
  () =>
    edicao(
      'Vendas no trimestre',
      [
        forma(mar),
        linha('RELATÓRIO EXECUTIVO     /     01 — 03     2026', 15, lima, 18),
        forma(lima, 18, 29, 174, 0.5),
        manchete('Vendas no trimestre', 57, '#ffffff', 44),
        linha('Pedidos entregues   ·   Dados fictícios', 19, lima, 72),
        grafico(barras, 6, 100, 198, 132),
        linha('+50% de janeiro a março', 36, '#ffffff', 253, 18, 174, { negrito: true }),
      ],
      [
        linha('01    /    RESUMO', 15, mar, 18),
        linha('O canal direto puxou a alta', 42, mar, 37, 18, 174, { negrito: true }),
        linha(
          'Dos 40 pedidos a mais em março, 30 vieram da loja virtual. Os parceiros responderam pelos outros 10.',
          24,
          mar,
          61,
        ),
        forma('#e4f4ea', 0, 102, 210, 57),
        ...['296', '180', '116'].flatMap((n, i) => [
          linha(n, 48, mar, 111, 18 + i * 60, 54, { negrito: true }),
          linha(['Pedidos', 'Loja virtual', 'Parceiros'][i]!, 20, mar, 135, 18 + i * 60, 54),
        ]),
        linha('Participação no trimestre', 34, mar, 174),
        grafico(
          `par(bg="white",mar=rep(0,4))
plot.new()
plot.window(c(0,296),c(0,1),xaxs="i")
rect(c(0,180),.1,c(180,296),.9,col=c("#073634","#cbf781"),border=NA)
text(c(90,238),.5,c("Loja virtual   61%","Parceiros   39%"),col=c("white","#073634"),font=2,cex=1.9)`,
          18,
          196,
          174,
          40,
        ),
        linha(
          'A loja já concentra seis em cada dez pedidos. Vale reforçar a expedição antes da próxima campanha.',
          23,
          mar,
          248,
        ),
      ],
      [
        linha('02    /    OPERAÇÃO', 15, mar, 18),
        linha('Pedidos por canal', 42, mar, 37, 18, 174, { negrito: true }),
        em(
          tabelaDe(
            [
              ['Mês', 'Loja virtual', 'Parceiros', 'Total'],
              ['Janeiro', '45', '35', '80'],
              ['Fevereiro', '60', '36', '96'],
              ['Março', '75', '45', '120'],
              ['Trimestre', '180', '116', '296'],
            ],
            mar,
            21,
          ),
          18,
          66,
          174,
        ),
        linha('A loja virtual abriu distância', 32, mar, 146, 18, 174, { negrito: true }),
        grafico(canais, 18, 162, 174, 84),
        linha(
          'A loja ganhou 30 pedidos por mês desde janeiro, e os parceiros, 10. Em fevereiro, os parceiros ficaram quase parados.',
          21,
          mar,
          254,
        ),
      ],
      [
        forma('#e4f4ea', 0, 0, 210, 62),
        linha('03    /    PLANO', 15, mar, 18),
        linha('Chegar a 125 pedidos em abril', 42, mar, 32, 18, 174, { negrito: true }),
        em(
          tabelaDe(
            [
              ['Ação', 'Responsável', 'Prazo'],
              ['Separar 80 espaços', 'Expedição', '5 de abril'],
              ['Rever os prazos', 'Comercial', '12 de abril'],
              ['Testar aviso de entrega', 'Atendimento', '19 de abril'],
              ['Comparar com a meta', 'Gerência', '30 de abril'],
            ],
            mar,
            18,
          ),
          18,
          74,
          174,
        ),
        linha('De onde vem a meta', 32, mar, 148, 18, 174, { negrito: true }),
        grafico(meta, 18, 164, 174, 62),
        forma(mar, 0, 240, 210, 57),
        linha('Decisão pedida', 18, lima, 250, 18, 50, { negrito: true }),
        linha('Aprovar uma pessoa a mais na expedição durante o mês de abril.', 25, '#ffffff', 248, 72, 120, {
          negrito: true,
        }),
      ],
    ),
);
