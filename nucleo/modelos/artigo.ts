import type { Bloco, Estilo } from '../tipos';
import { codigo, documento, meia, modelo, peca, tabelaDe, texto } from './comum';

const TINTA = '#1d2230', VINHO = '#7a2338', APOIO = '#565c69', C = 'Crimson Pro';
const base: Estilo = { fonte: C, tamanho: 17.5, entrelinha: 1.42, cor: TINTA };
const corpo = (t: string) => texto(t, { ...base, alinhamento: 'justify' });
const secao = (t: string) => texto(t, { fonte: C, tamanho: 22, peso: 600, entrelinha: 1.2, cor: VINHO });
const legenda = (numero: string, t: string): Bloco => ({
  tipo: 'texto', id: '', html: `<p><strong>${numero}</strong> ${t}</p>`,
  estilo: { fonte: C, tamanho: 15.5, entrelinha: 1.38, cor: APOIO },
});
const abertura = peca(
  'abertura-do-artigo',
  `<header>
  <h1>{{titulo}}</h1>
  <p class="autores">{{autores}}</p>
  <p class="local">{{instituicao}}</p>
  <section><h2>Resumo</h2><div><p>{{resumo}}</p><p class="chaves"><b>Palavras-chave:</b> {{palavras_chave}}</p></div></section>
</header>`,
  `header { font: 17px/1.4 'Crimson Pro', serif; color: ${TINTA}; }
h1 { margin: 0 0 14px; font-size: 43px; font-weight: 600; line-height: 1.04; letter-spacing: -0.02em; text-wrap: balance; }
p { margin: 0; }
.autores { font-size: 19px; }
.local { margin-top: 2px; font-style: italic; color: ${APOIO}; }
section { display: grid; grid-template-columns: 84px 1fr; margin: 20px 0 4px; padding: 15px 0 16px; border-block: 1px solid ${TINTA}; }
h2 { margin: 0; font-size: 17px; font-weight: 600; color: ${VINHO}; }
.chaves { margin-top: 8px; font-size: 16px; color: ${APOIO}; }
b { font-weight: 600; }`,
  {
    titulo: 'Luz e crescimento de mudas em viveiro',
    autores: 'Ana Lima, Bruno Reis e Célia Nunes',
    instituicao: 'Laboratório de Botânica Experimental. Dados fictícios.',
    resumo: 'Medimos a altura de dez mudas depois de 30 dias sob cinco durações de luz. Cada hora a mais de luz por dia correspondeu a 2 cm a mais na altura média. A relação foi linear entre duas e seis horas.',
    palavras_chave: 'viveiro, fotoperíodo, regressão linear',
  },
);
const referencias = peca(
  'referencias',
  '<ol><li>{{referencia_1}}</li><li>{{referencia_2}}</li><li>{{referencia_3}}</li></ol>',
  `ol { margin: 0; padding: 0 0 0 22px; font: 15.5px/1.4 'Crimson Pro', serif; color: ${TINTA}; }
li { padding-left: 5px; }
li + li { margin-top: 5px; }
li::marker { color: ${APOIO}; }`,
  {
    referencia_1: 'Lima, A.; Reis, B. Protocolo de iluminação em viveiro, versão 2. Caderno de dados simulados, 2026.',
    referencia_2: 'Nunes, C. Medidas de altura em mudas, lote 4. Caderno de dados simulados, 2026.',
    referencia_3: 'R Core Team. R: A Language and Environment for Statistical Computing. Viena, 2026.',
  },
);
const eixos = 'par(family = "serif", mar = c(3.2, 3.2, .4, .4), mgp = c(2, .5, 0), las = 1, bty = "l", tcl = -.25, col.axis = "#1d2230", fg = "#1d2230")';
const pagina1: Bloco[] = [
  abertura,
  secao('1  Introdução'),
  corpo('A luz é o recurso mais caro de um viveiro coberto. Saber quanto cada hora acrescenta ao crescimento ajuda a decidir até quando vale mantê-la acesa.'),
  secao('2  Métodos'),
  corpo('Distribuímos dez mudas da mesma idade em cinco regimes de luz, de duas a seis horas por dia, com duas mudas em cada um. Depois de 30 dias, medimos a altura do solo até a última folha e ajustamos uma reta por mínimos quadrados.'),
  { ...codigo('horas  <- rep(2:6, each = 2)\naltura <- c(6, 8, 8, 10, 10, 12, 12, 14, 14, 16)\najuste <- lm(altura ~ horas)'), estilo: { tamanhoCodigo: 13 } },
  corpo('O modelo escreve a altura de cada muda como a soma de uma parte que depende da luz e de um erro:'),
  texto('altura = a + b × horas + erro', { ...base, tamanho: 19, italico: true, alinhamento: 'center' }),
  corpo('O valor de b é o ganho em centímetros por hora de luz. A reta supõe que esse ganho é constante. Conferimos a suposição com o gráfico de resíduos, na Figura 2.'),
  corpo('Todas as mudas receberam a mesma quantidade de água, no mesmo horário, e trocaram de lugar na bancada a cada cinco dias. Assim, a posição do vaso pesa menos no resultado.'),
];
const pagina2: Bloco[] = [
  secao('3  Resultados'),
  corpo('A altura média subiu de 7 cm, com duas horas de luz, para 15 cm, com seis horas (Figura 1).'),
  codigo(`${eixos}
plot(horas, altura, pch = 21, cex = 1.5, bg = "white", col = "#1d2230", lwd = 1.6,
     xlab = "Luz (horas por dia)", ylab = "Altura (cm)", ylim = c(4, 18), xlim = c(1.8, 6.2))
abline(ajuste, col = "#7a2338", lwd = 2.5)
text(4.62, 10.6, "altura = 3 + 2 × horas", adj = 0, font = 3, cex = 1.15, col = "#7a2338")`, false),
  legenda('Figura 1.', 'Altura das mudas depois de 30 dias. A reta vale de duas a seis horas.'),
  legenda('Tabela 1.', 'Coeficientes da regressão. O teste t tem oito graus de liberdade.'),
  tabelaDe([['Termo', 'Estimativa', 'Erro padrão', 't', 'Valor p'], ['Intercepto', '3,00', '1,061', '2,83', '0,0222'], ['Luz (h)', '2,00', '0,250', '8,00', '< 0,0001']], TINTA, 16),
  corpo('A duração da luz explica 88,9% da variação da altura. O intervalo de confiança de 95% para o ganho por hora vai de 1,42 a 2,58 cm.'),
  corpo('A previsão do modelo para quatro horas é de 11 cm, igual à média observada nesse grupo. Nos outros quatro grupos, a reta também passa pela média.'),
];
const pagina3: Bloco[] = [
  secao('4  Discussão'),
  corpo('A diferença de 8 cm entre os extremos é quatro vezes a distância entre duas mudas do mesmo grupo. O efeito da luz é, portanto, bem maior que a variação individual observada.'),
  meia(codigo(`${eixos}
plot(horas, resid(ajuste), pch = 21, cex = 1.5, bg = "white", col = "#1d2230", lwd = 1.6,
     xlab = "Luz (horas por dia)", ylab = "Resíduo (cm)", yaxt = "n", ylim = c(-1.6, 1.6), xlim = c(1.8, 6.2))
axis(2, -1:1)
abline(h = 0, col = "#7a2338", lwd = 2.5)`, false)),
  meia(legenda('Figura 2.', 'Resíduos do ajuste. Cada muda fica 1 cm acima ou abaixo da reta, sem curva nem abertura. Nada contraria a suposição de ganho constante.')),
  corpo('Duas mudas por grupo dão pouca informação sobre a variação natural. O próximo ensaio deve usar dez mudas por grupo e incluir oito e dez horas de luz, para descobrir quando o ganho diminui.'),
  secao('5  Conclusão'),
  corpo('Entre duas e seis horas diárias, mais luz correspondeu a mudas mais altas, em ritmo constante de 2 cm por hora. O resultado vale só para esse intervalo.'),
  secao('Dados e código'),
  corpo('O código abaixo calcula a altura média de cada grupo com os dados da seção 2.'),
  { ...codigo('tapply(altura, horas, mean)'), estilo: { tamanhoCodigo: 13 } },
  secao('Referências'),
  referencias,
];

export const artigo = modelo('artigo', 'Artigo científico', 'Figuras, tabelas e regressão', 'Profissionais', () => {
  const p = documento('Luz e crescimento', 'm', pagina1, pagina2, pagina3);
  for (const b of p.secoes.flatMap((s) => s.blocos)) if (b.tipo === 'tabela') b.estilo = { ...b.estilo, fonte: C };
  p.pagina = {
    ...p.pagina, margemLateral: 30, margemVertical: 24,
    cabecalho: { texto: 'Botânica experimental, nota de pesquisa 4', numero: true, fonte: C, cor: APOIO },
    rodape: { numero: false, titulo: false, data: false },
  };
  return p;
});
