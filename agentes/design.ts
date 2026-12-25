import { CLIMAS } from '../nucleo/climas';
import { FONTES_DO_APP, type GeneroDaFonte } from '../nucleo/fontes';
import type { Edicao } from '../nucleo/edicoes';
import type { NovoElemento } from './oficina';

const FUNDO = '#eaf0ec', TINTA = '#0d2b2f', DESTAQUE = '#e8472b', APOIO = '#a5c0b8';
const G = { fonte: 'Hanken Grotesk', cor: TINTA } as const;
const em = (x: number, y: number, largura: number, altura?: number) => ({ x, y, largura, altura: altura ?? 12, alturaAutomatica: altura === undefined });
const texto = (html: string, estilo: object, moldura: object): Edicao => ({ acao: 'inserir_bloco', bloco: { tipo: 'texto', html, estilo: { ...G, ...estilo }, moldura } });

/** Um documento pequeno, montado do começo ao fim. Um teste cria os elementos e aplica as edições como estão aqui. */
export const EXEMPLO_DE_DESIGN: { elementos: NovoElemento[]; projeto: { titulo: string; edicoes: Edicao[] } } = {
  elementos: [
    {
      rotulo: 'Rio: abertura',
      html: `<section>
  <svg viewBox="0 0 794 1123" aria-hidden="true"><g fill="none" stroke="${APOIO}">
    <circle cx="560" cy="740" r="80" stroke-width="7"/><circle cx="560" cy="740" r="140" stroke-width="5"/><circle cx="560" cy="740" r="210" stroke-width="3.5"/>
    <circle cx="560" cy="740" r="295" stroke-width="2.4"/><circle cx="560" cy="740" r="395" stroke-width="1.5"/></g>
    <circle cx="560" cy="740" r="32" fill="${DESTAQUE}"/></svg>
  <h1>{{titulo}}</h1>
  <p class="resumo">{{resumo}}</p>
  <footer><span>{{lugar}}</span><span>{{periodo}}</span></footer>
</section>`,
      css: `section { position: relative; height: 1123px; overflow: hidden; background: ${TINTA}; color: ${FUNDO}; font-family: 'Hanken Grotesk', sans-serif; }
svg { position: absolute; inset: 0; width: 100%; height: 100%; }
h1 { position: absolute; left: 68px; top: 62px; width: 640px; margin: 0; font: 300 104px/0.98 'Newsreader Display', serif; letter-spacing: -0.035em; }
.resumo { position: absolute; left: 68px; top: 300px; width: 300px; margin: 0; font-size: 19px; line-height: 1.45; }
footer { position: absolute; left: 68px; right: 68px; bottom: 60px; display: flex; justify-content: space-between; font-size: 15px; font-weight: 600; }`,
      exemplo: { titulo: 'O rio voltou a respirar', resumo: 'Em seis meses, o oxigênio da água dobrou e passou do mínimo para a vida dos peixes.', lugar: 'Rio Claro, ponto 3', periodo: 'Janeiro a junho de 2026' },
    },
    {
      rotulo: 'Rio: medida',
      html: '<div><strong>{{valor}}</strong><p>{{frase}}</p></div>',
      css: `div { display: grid; grid-template-columns: auto 1fr; align-items: last baseline; gap: 22px; color: ${TINTA}; font-family: 'Hanken Grotesk', sans-serif; }
strong { margin-left: -0.03em; font: 300 150px/1 'Newsreader Display', serif; letter-spacing: -0.05em; color: ${DESTAQUE}; }
p { margin: 0; max-width: 270px; font-size: 18px; line-height: 1.4; }`,
      exemplo: { valor: '2×', frase: 'mais oxigênio em junho do que em janeiro, com a mesma vazão de água.' },
    },
    {
      rotulo: 'Rio: colunas', tipo: 'funcao', icone: 'grafico',
      r: `colunas <- function(
  dados,                # Dados: nome na primeira coluna, número na segunda
  minimo = 5,           # Linha de referência
  cor = "${DESTAQUE}",      # Cor de quem passou da linha
  apoio = "${APOIO}",    # Cor das outras
  tinta = "${TINTA}",    # Cor da letra
  largura, altura
) {
  nome <- dados[[1]]; valor <- dados[[2]]
  l <- largura * 3.78; a <- altura * 3.78; passo <- l / length(valor); escala <- (a - 64) / max(valor)
  x <- (seq_along(valor) - 1) * passo; topo <- a - 30 - valor * escala; linha <- a - 30 - minimo * escala
  html(c(
    sprintf('<svg viewBox="0 0 %.1f %.1f">', l, a),
    sprintf('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s"/>', x, topo, passo * 0.86, valor * escala, ifelse(valor >= minimo, cor, apoio)),
    sprintf('<text class="valor" x="%.1f" y="%.1f">%s</text>', x, topo - 10, format(valor, decimal.mark = ",", trim = TRUE)),
    sprintf('<text class="nome" x="%.1f" y="%.1f">%s</text>', x, a - 6, escapar(nome)),
    sprintf('<path d="M0 %.1f H%.1f" stroke="%s" stroke-width="1.5" stroke-dasharray="2 5"/>', linha, l, tinta),
    '</svg>'
  ), sprintf("svg { display: block; width: 100%%; font-family: 'Hanken Grotesk', sans-serif; fill: %s; } .valor { font-size: 24px; font-weight: 700; } .nome { font-size: 15px; }", tinta))
}`,
      exemplo: { dados: "data.frame(mes = c('Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'), oxigenio = c(3.1, 3.3, 3.9, 4.3, 5.8, 6.4))" },
    },
  ],
  projeto: {
    titulo: 'O rio voltou a respirar',
    edicoes: [
      { acao: 'mudar_documento', pagina: { fundo: FUNDO, rodape: { numero: false, titulo: false, data: false } } },
      { acao: 'inserir_secao', modo: 'livre', rodape: false },
      { acao: 'remover_secao', id: 's1' },
      { acao: 'inserir_elemento', nome: 'rio-abertura', bloco: { moldura: em(0, 0, 210, 297), camada: 1 } },
      { acao: 'inserir_secao', modo: 'livre', rodape: false },
      { acao: 'inserir_bloco', bloco: { tipo: 'codigo', r: 'oxigenio <- data.frame(mes = c("Jan", "Fev", "Mar", "Abr", "Mai", "Jun"), mg = c(3.1, 3.3, 3.9, 4.3, 5.8, 6.4))', mostrarCodigo: false, mostrarResultado: false, moldura: em(18, 285, 20, 5) } },
      texto('<p>Maio foi o primeiro mês acima do mínimo</p>', { fonte: 'Newsreader Display', peso: 300, tamanho: 58, entrelinha: 1.02, espacamento: -0.025 }, em(18, 18, 150)),
      { acao: 'inserir_elemento', nome: 'rio-colunas', campos: { dados: 'oxigenio' }, bloco: { moldura: em(18, 66, 174, 96) } },
      texto('<p>Miligramas de oxigênio por litro. A linha marca 5, o mínimo para os peixes.</p>', { tamanho: 13 }, em(18, 165, 120)),
      { acao: 'inserir_elemento', nome: 'rio-medida', bloco: { moldura: em(18, 180, 150) } },
      { acao: 'inserir_bloco', bloco: { tipo: 'forma', forma: 'retangulo', cantos: 0, estilo: { fundo: TINTA }, moldura: em(0, 236, 210, 61) } },
      texto('<p>O que falta</p>', { cor: APOIO, tamanho: 15, peso: 600 }, em(18, 249, 42)),
      texto('<p>Manter a estação de tratamento ligada nos fins de semana. É nesses dias que o oxigênio ainda cai abaixo de 5.</p>', { cor: FUNDO, tamanho: 21, entrelinha: 1.4 }, em(66, 247.5, 126)),
    ],
  },
};

const NOMES: Record<GeneroDaFonte, string> = { serifa: 'Com serifa', 'sem-serifa': 'Sem serifa', destaque: 'De destaque', codigo: 'De código' };
const fontes = (Object.keys(NOMES) as GeneroDaFonte[]).map(g => `- ${NOMES[g]}: ${FONTES_DO_APP.filter(f => f.genero === g).map(f => `${f.nome} (${f.pesos.join(', ')})`).join('; ')}.`).join('\n');
const cerca = (tipo: string, t: string) => '```' + tipo + '\n' + t + '\n```';
const elementos = EXEMPLO_DE_DESIGN.elementos.map(e => `### ${e.rotulo}\n${e.r ? cerca('r', e.r) : `${cerca('html', e.html!)}\n${cerca('css', e.css!)}`}\nexemplo: ${JSON.stringify(e.exemplo)}`).join('\n\n');

/** Uma página em partes, como a IA manda. Um teste monta este exemplo. */
export const EXEMPLO_DE_PAGINA = { cor: '#ff5a36', cabecalho: ['Clínica Aurora', 'Atendimento', '2026'], partes: [
  { tipo: 'titulo', texto: 'A fila caiu pela metade', apoio: 'O que mudou nas seis unidades, de janeiro a junho.' },
  { tipo: 'grafico', titulo: 'Espera média', desenho: 'colunas', nomes: ['jan', 'mar', 'jun'], valores: [42, 35, 20], destaque: 'jun', depois: ' min' },
  { tipo: 'numero', valor: '−52%', texto: 'no tempo de espera' },
  { tipo: 'texto', titulo: 'Uma fila só', texto: 'Quem chega vai para o primeiro consultório livre.' }] };
/** O guia que toda IA lê antes de desenhar. Curto de propósito: o que é regra de medida, o RDarter já faz sozinho. */
export const DESIGN = `# Desenhar uma página sem modelo
Você diz o que vai na página, e o RDarter cuida de medidas, letras e cores. Vai em paginas de criar_projeto, ou na ação desenhar_pagina.
${JSON.stringify(EXEMPLO_DE_PAGINA)}

clima: um no documento inteiro. Sem ele, o RDarter escolhe pelo assunto.
${Object.entries(CLIMAS).map(([n, c]) => `- ${n}: ${c.para}`).join('\n')}
cor: uma só, viva e limpa, tirada do assunto: “#00b46e”, e não “#2f7d4f”. O resto sai dela. cor, clima e cabecalho valem no documento inteiro.
fundo: papel, escuro ou destaque. Use escuro ou destaque em uma página a cada três.

partes, de 3 a 5 por página:
- titulo {texto, apoio}: a conclusão, em 2 a 6 palavras. “A fila caiu pela metade”, e não “Resultados”.
- numero {valor, texto}: valor curto, como “−52%” ou “R$ 4,2 mi”.
- grafico {titulo, desenho, nomes, valores, series, destaque, antes, depois}. antes e depois são a unidade, como “R$ ” e “ min”. Desenhos: colunas, linha (tempo), barras (ordem), rosca, divisao, blocos, malha (partes do todo); com series e uma lista de valores para cada: duplas (antes e depois), linhas, calor, dispersao (com eixos: 2 nomes), cronograma (valores: [início, fim] de cada nome).
- texto {titulo, texto}: até 40 palavras.
- tabela {titulo, linhas: ["Loja | Vendas", "Centro | 12"]}
- lista {titulo, itens: ["Nome | valor"]}
- etapas {itens: ["Nome | explicação"]}: de 3 a 5.
- citacao {texto, autor}: só fala que a pessoa deu.
- foto {nome}: sem nome, o RDarter escolhe. Uma página vazia ganha uma sozinha.
- assinatura {itens: ["Nome | cargo"]}

O que deixa bom:
- Capa: titulo com apoio, foto e 2 números. Meio: 1 gráfico e 2 ou 3 partes pequenas. Fim: etapas ou lista com o que fazer.
- Páginas vizinhas com partes diferentes: a prova, a comparação, o detalhe, a decisão.
- Cada dado aparece uma vez. Use só números que a pessoa deu, e confira as contas.
- Junto de páginas de modelos, a cor e a letra se igualam sozinhas.
Para desenhar em HTML e CSS do zero, leia o assunto desenhar.`;

export const DESENHAR = `# Desenhar em HTML e CSS

O documento tem de parecer feito por um estúdio, para aquele assunto e para aquela pessoa. Se ele serviria para qualquer outra empresa só trocando o texto, ainda não está pronto.

## 1. Decida antes de criar
Escreva para você, em cinco linhas:
1. Quem lê, onde lê e a única frase que essa pessoa precisa lembrar. Essa frase é o título da abertura.
2. Uma ideia visual tirada do assunto: um objeto, um lugar, um material, um gesto. Para um rio, os círculos de uma gota na água. Ela vira a marca do documento, em SVG ou CSS: aparece na abertura e volta em pelo menos duas páginas de dentro, maior, cortada pela borda, em outra cor ou como parte de um gráfico.
3. Quatro cores: folha, tinta, destaque e apoio. Tire do assunto, e fuja da primeira que vem à cabeça: azul de empresa, roxo com gradiente, bege com terracota.
4. Duas fontes: uma com personalidade, para títulos e números; outra neutra, para o texto. O caráter vem do assunto: Oswald ou Bebas Neue para força e evento, Playfair Display para moda e festa, EB Garamond para tradição, IBM Plex Mono para técnica, Montserrat ou Poppins em 700 para energia, Newsreader Display para calma.
5. O papel de cada página, com uma composição diferente para cada uma: abertura, prova, detalhe, decisão.

## 2. Crie os elementos deste documento
A biblioteca não é o limite. Para cada documento novo, crie de 3 a 6 elementos com salvar_elemento, com o desenho que você decidiu acima. Os que já existem servem quando a pessoa pede para seguir um padrão dela.
- Os que mais rendem: abertura de folha inteira, número com uma frase, gráfico em R com a fonte do documento, comparação, linha do tempo, citação, decisão final.
- Todo texto que a pessoa pode querer mudar é um campo \`{{nome}}\`.
- Dê o nome do assunto no rótulo, como "Rio: abertura", para a biblioteca ficar organizada.
- Crie um elemento quando ele tem um desenho próprio. Um parágrafo é um bloco de texto.
- Vale tudo o que o CSS desenha: grid, SVG no HTML, clip-path, gradiente, writing-mode, letra gigante, forma cortada pela borda da folha. Evite filter, backdrop-filter e sombra desfocada, que viram imagem no PDF.

## 3. Página
- Relatório curto, apresentação, proposta, pôster, currículo e cardápio: seções livres. Elas têm fundo até a borda e posição exata.
- Texto longo, como artigo, apostila e contrato: uma seção em fluxo, com abertura livre e elementos seus no meio do texto.
- A4 em retrato tem 210 por 297 mm, ou 794 por 1123 px. 1 mm são 3,78 px. Um elemento de folha inteira tem 1123 px de altura no CSS, usa a moldura { x: 0, y: 0, largura: 210, altura: 297, alturaAutomatica: false } e fica em uma seção com \`rodape: false\`. Ao salvar, mande \`folha: true\` para ver a folha toda.
- Use poucas colunas, e sempre as mesmas. Com margem de 18 mm: duas de 84 (x 18 e 108), três de 54 (x 18, 78 e 138), ou uma estreita para rótulos (x 18, largura 42) e uma larga para o conteúdo (x 66, largura 126).
- Alinhe pela esquerda. Centralize só quando houver motivo.
- Nenhuma linha ou desenho passa por cima de um texto. Um texto sobre foto ou desenho precisa de uma área calma atrás.
- O último conteúdo da folha termina entre 255 e 279 mm. Espaço vazio é bom em volta do que importa, e ruim sobrando no fim da página.
- O rodapé automático sai em Times New Roman. Desligue em mudar_documento e ponha o número da página em um elemento seu, ou use \`cabecalho\`, que aceita fonte e cor.

### Composições
Use uma diferente em cada página, e nem toda página começa por um título no alto à esquerda:
- Um número ou uma palavra de 200 px ou mais, que ocupa a largura toda, com uma frase pequena ao lado.
- Folha dividida: um lado inteiro de cor ou imagem, o outro com o texto.
- O gráfico é a página: vai de borda a borda, e o título fica dentro dele, na área vazia.
- Linha do tempo ou caminho que atravessa a folha, com os textos presos a ela.
- Tabela como peça principal, com letra grande e uma linha em destaque.
- Mesma forma pequena repetida muitas vezes, uma por item, para mostrar quantidade.
- Coluna estreita de rótulos e coluna larga de conteúdo.
- Frase única em letra grande, no meio de muito espaço, em folha de cor.
- Desenho do assunto explicado por setas e notas curtas.

## 4. Letra
- Diferença grande entre os tamanhos. Em A4: texto de 14 a 18 px, legenda de 12 a 13, título de página de 40 a 64, título de abertura de 80 a 130, número de destaque de 90 a 260. Nada abaixo de 11 px.
- Entrelinha de 1.4 a 1.6 no texto e de 1 a 1.1 nos títulos. Abaixo de 1, a moldura corta o topo da letra. Letra grande pede \`espacamento\` de -0.02 a -0.04.
- Linha de texto com 45 a 75 letras. Em A4, isso dá cerca de 126 mm com letra de 17 px.
- Escolha a fonte em todo bloco de texto e de tabela: sem \`estilo.fonte\`, eles saem em Times New Roman.
- Só estas fontes vão no PDF, com estes pesos. Um peso que não existe sai deformado:
${fontes}

## 5. Cor
- A cor de destaque marca uma coisa por página: a que responde à pergunta da pessoa.
- Uma ou duas folhas, ou faixas largas, com a tinta de fundo dão ritmo ao documento.
- Texto precisa de contraste de 4,5 com o fundo. Cinza claro sobre branco não passa.

## 6. Gráficos e números
- O título diz a conclusão: "Maio foi o primeiro mês acima do mínimo", e não "Oxigênio por mês".
- Uma série em destaque e as outras apagadas. Valores e nomes ao lado do que mostram, sem legenda, sem grade e sem moldura.
- Evolução pede linha ou colunas. Ordem entre itens pede barras deitadas. Partes de um todo pedem uma barra só, dividida. Meta pede a linha da meta no mesmo gráfico.
- Um bloco de código desenha com a letra do sistema. Para usar a fonte do documento, faça uma função em R que devolve html() com um SVG, como a do exemplo. Ao salvar, mande em \`exemplo\` o código R dos dados, e a imagem vem na resposta.
- Calcule no R os números que saem dos dados: totais, diferenças e porcentagens. Confira cada número do texto com a saída do teste.
- Explique um número uma vez. Repetir o mesmo dado em cartão, gráfico, tabela e texto enche a página e não informa.

## 7. O que denuncia um documento feito no automático
- Quatro cartões cinza iguais com cantos arredondados. Faixa preta arredondada no topo.
- Caixa com uma barra colorida na esquerda. Etiqueta em maiúsculas em cima de cada título.
- Todas as páginas com a mesma receita: título, gráfico, tabela, parágrafo.
- Emoji no lugar de ícone. Sombra em tudo. Tudo centralizado.
- Títulos que só dão nome à seção, como "Principais pontos" e "Conclusão".
- Página que acaba no meio.

## 8. Pontos de partida
Escolha uma direção pelo assunto e mude as cores e a marca. Cada uma traz folha, tinta e destaque.
- Editorial: Crimson Pro e Work Sans. Números enormes em peso 300, fios finos. #eef0ea, #1c2420, #0f7a5a.
- Suíça: Inter em 700 e 400. Título gigante na esquerda, grade à vista, muito branco. #ffffff, #111111, #e4002b.
- Técnica: IBM Plex Sans e IBM Plex Mono. Papel milimetrado, cotas, figuras numeradas. #f1f5fb, #10233f, #1f5eff.
- Noturna: Work Sans e JetBrains Mono. Folha escura e um ponto de luz. Para tela, gasta muita tinta. #11151c, #edf0f5, #ffb000.
- Cartaz: Bebas Neue (só 400) e Work Sans. Blocos de cor cheia, letra cortada pela borda. #f7d23e, #1a1a2e, #e63329.
- Acadêmica: EB Garamond e Source Sans 3. Coluna estreita com notas na margem. #ffffff, #1d2433, #8a1c2b.
- Leve: DM Sans e Lora. Formas redondas grandes e ilustração simples em SVG. #f3f6ff, #26305c, #ff6f59.

## 9. Olhe e refaça
Depois de ver_paginas, corrija tudo o que vier em \`corrigir\` e pense no que vier em \`melhorar\`. Depois responda, olhando as imagens:
1. O que se vê primeiro em cada página é o mais importante dela?
2. As páginas são do mesmo documento e têm composições diferentes?
3. Se cobrir o texto, ainda dá para adivinhar o assunto?
4. Sobra espaço no fim de alguma página? Há algo espremido?
Faça pelo menos uma rodada de melhoria, mesmo sem nenhum erro.

## 10. Um exemplo inteiro
Ele ensina como se constrói. As fontes, as cores, os círculos, a ordem das páginas e o desenho das colunas são daquele rio: no seu documento, use outros.

${elementos}

### Edições
${cerca('json', JSON.stringify(EXEMPLO_DE_DESIGN.projeto.edicoes, null, 1))}`;
