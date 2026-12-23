import { edicao, grafico, letreiro, linha, modelo, prancha } from './comum';

const noite = '#031d29';
const cidade = `set.seed(201)
rosa <- "#ff328b"
t <- seq(0,2*pi,length.out=400)
for(r in 110:61) polygon(105+r*cos(t),122+r*sin(t),col="#ff168409",border=NA)
y <- seq(-61,61,length.out=360)
largura <- sqrt(61^2-y^2)
cores <- colorRampPalette(c("#ffdc77","#ff7234","#ff0084"))(360)
faixas <- y< -18 | (y+18)%%9 > (y+18)/12
segments(105-largura[faixas],122+y[faixas],105+largura[faixas],122+y[faixas],col=cores[faixas],lwd=2)
for(i in 1:3){
  for(x in seq(-4,210,4+i*3)){
    topo <- 161-abs(x-105)*.48+runif(1,-22,20)+i*7
    cor <- c("#841356","#361042","#031d29")[i]
    rect(x,topo,x+5+i*3,200,col=cor,border=NA)
    segments(x+3,topo,x+3,topo-runif(1,0,15),col=cor,lwd=2)
    if(topo<199) for(j in seq(topo+2,201,3)){
      luz <- sample(c(NA,"#ffa343",rosa,"#36f1ff"),1,prob=c(.65,.15,.15,.05))
      segments(x+1,j,x+runif(1,2,4+i*3),j,col=luz,lwd=2)
    }
  }
}
rect(0,199,210,297,col="#031d29",border=NA)
for(l in c(6,1)){
  cor <- if(l==6) "#ff008833" else "#ff56ad"
  x <- seq(-600,810,47)
  segments(105+(x-105)*.08,199,x,297,col=cor,lwd=l)
  abline(h=199+98*(0:10/10)^2.5,col=cor,lwd=l)
}
abline(h=199,col="#ffc378",lwd=3)`;

const cores = ['#36f1ff', '#ff6bb3', '#ffb454', '#c9a0ff'];
const titulo = 'font:700 68px/1.2 "Montserrat",sans-serif;letter-spacing:-.06em;color:#ffe3bc;';
const programas = [
  ['22h00', 'Sinal aberto', 'Notícias curtas da cidade e a primeira música da noite.'],
  ['22h30', 'Baixo contínuo', 'Uma seleção instrumental para quem ainda está na estrada.'],
  ['23h15', 'Cidade lenta', 'Cartas de ouvintes, lidas sem pressa e com som de chuva.'],
  ['23h45', 'Última faixa', 'Um disco inteiro resumido em quinze minutos.'],
] as const;
const letreiros = `cores <- c("#36f1ff","#ff3d9a","#ffa343","#a56bff")
t <- seq(0,2*pi,length.out=200)
for(r in seq(150,30,-4)) polygon(190+r*cos(t),20+r*sin(t),col="#ff168407",border=NA)
for(i in 1:4){
  y <- 54+(i-1)*53
  for(l in c(26,18,12,7)) rect(18,y,192,y+43,border=paste0(cores[i],"22"),lwd=l)
  rect(18,y,192,y+43,border=cores[i],lwd=3,col="#04161f")
  segments(73,y+7,73,y+36,col=cores[i],lwd=2)
  segments(c(40,170),y+43,c(40,170),y+53,col="#5d3a5f",lwd=3)
}`;
const chao = `for(l in c(6,1)){
  cor <- if(l==6) "#ff008822" else "#7a2a5c"
  segments(105+(seq(-600,810,47)-105)*.08,199,seq(-600,810,47),297,col=cor,lwd=l)
  for(h in 199+98*(0:10/10)^2.5) segments(0,h,210,h,col=cor,lwd=l)
}
rect(12,206,198,258,col="#031d29",border="#ff52a3",lwd=2)`;
const equalizador = `par(bg="#031d29",mar=rep(0,4))
v <- c(12,16,21,26,30,34,39,42,38,33,28,22,15)
plot(0,type="n",axes=FALSE,ann=FALSE,xlim=c(.5,13.5),ylim=c(-5,46),xaxs="i")
cor <- colorRampPalette(c("#36f1ff","#a56bff","#ff328b","#ffa343","#ffdc77"))(21)
for(i in 1:13) for(j in 1:21) {
  aceso <- 2*j<=v[i]+1
  rect(i-.38,2*j-1.7,i+.38,2*j-.3,col=if(aceso) cor[j] else "#0b2c3b",border=NA)
}
text(1:13,v+2.4,v,col="#ffe3bc",font=2,cex=1.15)
text(c(1,4,7,10,13),-2.6,c("22h","22h30","23h","23h30","0h"),col="#ffe3bc",cex=1.1)`;

export const neon = modelo('neon', 'Neon noturno', 'Cartaz, programa e audiência', 'Artísticos', () =>
  edicao('Depois das dez', [
    ...prancha(noite, cidade),
    linha('RÁDIO HORIZONTE    /    PROGRAMA FICTÍCIO', 16, '#ffe3bc', 12),
    letreiro(
      'Depois das dez',
      18,
      22,
      184,
      'font:700 82px/1.2 "Montserrat",sans-serif;letter-spacing:-.07em;color:#ffe3bc;text-shadow:3px 3px #ed197e;',
    ),
    letreiro(
      'SEXTA    /    22h – 00h',
      46,
      259,
      118,
      'font:700 25px/2 "Montserrat",sans-serif;text-align:center;color:#ffcd86;background:#031d29;border:2px solid #ff52a3;',
    ),
  ], [
    ...prancha(noite, letreiros),
    linha('RÁDIO HORIZONTE    /    PROGRAMAÇÃO', 16, '#ffe3bc', 12),
    letreiro('Duas horas no ar', 18, 22, 180, titulo),
    ...programas.flatMap(([hora, nome, texto], i) => [
      linha(hora, 42, cores[i]!, 64 + i * 53, 26, 48, { negrito: true }),
      linha(nome, 30, '#ffe3bc', 62 + i * 53, 78, 106, { negrito: true }),
      linha(texto, 18, '#d9c9d8', 77 + i * 53, 78, 104),
    ]),
    linha('Sexta, das 22h à meia-noite. Programa fictício.', 17, '#ffe3bc', 274),
  ], [
    ...prancha(noite, chao),
    linha('RÁDIO HORIZONTE    /    AUDIÊNCIA', 16, '#ffe3bc', 12),
    letreiro('O pico das onze', 18, 22, 180, titulo),
    linha('Ouvintes a cada dez minutos, em milhares', 20, '#ffe3bc', 56),
    grafico(equalizador, 14, 70, 182, 122),
    ...(
      [
        ['42 mil', 'ouvintes às 23h10, durante Baixo contínuo'],
        ['27 mil', 'ouvintes em média, nas duas horas'],
      ] as const
    ).flatMap(([n, t], i) => [
      linha(n, 48, cores[i]!, 212, 18 + i * 90, 80, { negrito: true }),
      linha(t, 18, '#ffe3bc', 233, 18 + i * 90, 76),
    ]),
    linha('Medição simulada em uma sexta-feira.', 16, '#ffe3bc', 274),
  ]),
  'Montserrat',
);
