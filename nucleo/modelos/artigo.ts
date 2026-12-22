import { codigo, edicao, letra, modelo, tabelaDe, texto } from './comum';

const tinta = '#202636',
  vinho = '#792e41';
const secao = (t: string) => texto(t, { tamanho: 22, negrito: true, cor: vinho });
export const artigo = modelo('artigo', 'Artigo científico', 'Figuras, tabelas e regressão', 'Profissionais', () =>
  edicao(
    'Luz e crescimento',
    [
      letra('BOTÂNICA EXPERIMENTAL     /     NOTA DE PESQUISA     04', 13, vinho),
      texto('Luz e crescimento de mudas em viveiro', {
        tamanho: 34,
        negrito: true,
        entrelinha: 1.15,
        cor: tinta,
      }),
      secao('Resumo'),
      texto(
        'Nesta simulação, cada hora adicional de luz correspondeu a 2 cm a mais na altura média das mudas após 30 dias. Os dados são fictícios.',
      ),
      secao('Métodos'),
      texto(
        'Distribuímos dez mudas em cinco regimes de luz, com duas réplicas por regime. Ajustamos uma reta por mínimos quadrados.',
      ),
      codigo(`horas <- rep(2:6, each = 2)
altura <- c(6, 8, 8, 10, 10, 12, 12, 14, 14, 16)
ajuste <- lm(altura ~ horas)`),
      secao('Resultados'),
      codigo(
        `par(bg="white", mar=c(3.3,3.4,.6,.6), cex.axis=1.15, mgp=c(2,.5,0), bty="n", col.axis="#202636")
plot(horas,altura,pch=19,col="#202636",xlab="Luz (h/dia)",ylab="Altura (cm)",las=1)
abline(ajuste,col="#792e41",lwd=2)`,
        false,
      ),

      texto(
        'Figura 1. Altura por tempo de exposição. A reta descreve o intervalo de duas a seis horas.',
        { italico: true, tamanho: 16 },
      ),
    ],
    [
      letra('BOTÂNICA EXPERIMENTAL     /     NOTA DE PESQUISA     04', 13, vinho),
      secao('Altura por grupo'),
      texto('Tabela 1. Altura das mudas após 30 dias, em centímetros, por duração diária da luz.', { italico: true }),
      tabelaDe(
        [
          ['Luz (h)', 'Mudas', 'Mínima', 'Média', 'Máxima'],
          ['2', '2', '6', '7', '8'],
          ['3', '2', '8', '9', '10'],
          ['4', '2', '10', '11', '12'],
          ['5', '2', '12', '13', '14'],
          ['6', '2', '14', '15', '16'],
        ],
        tinta,
      ),
      secao('Estimativas do modelo'),
      texto(
        'Tabela 2. Coeficientes da regressão da altura em centímetros sobre a duração diária da luz. O teste t bilateral tem oito graus de liberdade.',
        { italico: true },
      ),
      tabelaDe(
        [
          ['Termo', 'Estimativa', 'Erro padrão', 't', 'Valor p'],
          ['Intercepto', '3,00', '1,061', '2,83', '0,0222'],
          ['Luz (h)', '2,00', '0,250', '8,00', '< 0,0001'],
        ],
        tinta,
      ),
      texto(
        'No modelo, a duração da luz explica 88,9% da variação observada na altura. O erro padrão residual foi de 1,12 cm. O intervalo de confiança de 95% para a inclinação vai de 1,42 a 2,58 cm por hora.',
      ),
    ],
    [
      letra('BOTÂNICA EXPERIMENTAL     /     NOTA DE PESQUISA     04', 13, vinho),
      secao('Resíduos'),
      codigo(
        `par(bg="white", mar=c(3.3,3.4,.6,.6), cex.axis=1.15, mgp=c(2,.5,0), bty="n", col.axis="#202636")
plot(horas,resid(ajuste),pch=19,col="#202636",xlab="Luz (h/dia)",ylab="Resíduo (cm)",las=1,yaxt="n",ylim=c(-1.5,1.5))
axis(2,-1:1,las=1)
abline(h=0,col="#792e41",lwd=2)
segments(horas,0,horas,resid(ajuste),col="#792e41")`,
        false,
      ),
      texto('Figura 2. Resíduos do ajuste. Cada muda fica 1 cm acima ou abaixo da reta.', { italico: true, tamanho: 16 }),
      secao('Discussão'),
      texto(
        'As mudas expostas a duas horas de luz atingiram, em média, 7 cm. Com seis horas, a média chegou a 15 cm. A diferença de 8 cm é quatro vezes a distância entre as réplicas.',
      ),
      texto(
        'A regularidade da reta decorre da simulação. Em todos os grupos, uma muda ficou 1 cm acima da média e a outra, 1 cm abaixo. Em um viveiro, a umidade do substrato e a posição dos vasos poderiam ampliar essa dispersão.',
      ),
    ],
    [
      letra('BOTÂNICA EXPERIMENTAL     /     NOTA DE PESQUISA     04', 13, vinho),
      secao('Limites e próximos ensaios'),
      texto(
        'Duas réplicas por grupo dão pouca informação sobre a variabilidade. Para investigar se o ganho diminui em dias mais longos, o próximo ensaio deve incluir mais mudas por grupo e períodos de oito e dez horas.',
      ),
      texto(
        'Medir as mudas também no plantio permitiria distinguir o crescimento mensal das diferenças iniciais de altura.',
      ),
      secao('Conclusão'),
      texto(
        'Entre duas e seis horas diárias, mais luz correspondeu a mudas mais altas, em um ritmo constante de 2 cm por hora. O resultado vale só para esse intervalo e para os dados simulados desta nota.',
      ),
      secao('Dados e código'),
      texto('Este bloco recalcula a média de cada grupo a partir dos dados da primeira página.'),
      codigo('tapply(altura, horas, mean)'),
      texto('Para repetir a análise com outros dados, troque os valores de horas e altura no bloco da seção Métodos. As figuras e os cálculos mudam junto; as tabelas e o texto, não.'),
      secao('Referências'),
      texto(
        'Viveiro experimental. Protocolo de iluminação, versão 2. Caderno de dados simulados, 2026. Registro fictício.',
        { tamanho: 15 },
      ),
      texto('Viveiro experimental. Medidas de altura em mudas, lote 04. Caderno de dados simulados, 2026. Registro fictício.', {
        tamanho: 15,
      }),
    ],
  ),
);
