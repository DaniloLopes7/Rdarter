import { camposDoHtml } from '../nucleo/elemento';
import { EXEMPLOS_DE_ITEM } from '../nucleo/exemplos-de-item';
import { FONTES_DO_APP } from '../nucleo/fontes';
import { OPCOES } from '../nucleo/montar-quadro';
import { PECAS } from '../nucleo/pecas';
import { DESENHAR, DESIGN } from './design';

/** Vai para o agente assim que ele se conecta. */
export const INSTRUCOES = `O RDarter faz PDF com cara de estúdio: relatório, proposta, plano, pesquisa, apresentação. A pessoa vê e edita o mesmo documento no app.

Documento novo:
1. modelos com busca acha modelos prontos pelo assunto. Com ver, mostra o que preencher.
2. criar_projeto com paginas. Página de modelo: { de: "proposta/1", conteudo: { t1: "…" } }. Todo texto muda: escolha pelo que as páginas mostram. Se nenhuma serve, leia guia, assunto design, e desenhe com { cor, partes }. Dá para misturar: capa de modelo, meio desenhado. cor troca a cor do documento inteiro.
3. testar com ver: true roda o R e mostra todas as páginas em uma imagem, com a revisão.
4. Corrija com editar_projeto: preencher { secao, conteudo }, mudar_cores { destaque }, inserir_pagina, desenhar_pagina, remover_secao. ver_paginas mostra só o que mudou, ou uma página de perto.
5. exportar.

Documento que já existe: listar_projetos, ler_projeto e o passo 4.

Regras:
- Escreva no idioma da pessoa. Título diz a conclusão: “A fila caiu pela metade”, e não “Resultados”.
- Use os dados da pessoa e confira as contas. Não invente número, nome nem fala: se faltar, pergunte ou avise que é exemplo.
- Nada do texto do modelo pode sobrar. A resposta diz o que falta trocar.
- Respeite o limite de letras de cada texto.
- Substituir um arquivo ou elemento que já existe depende de a pessoa concordar. Só há acesso às pastas confiáveis.
- Para desenho próprio em HTML ou gráfico em R: guia, assuntos desenhar, projeto, elementos e itens.`;

const json = (v: unknown) => '```json\n' + JSON.stringify(v) + '\n```';

/** Os exemplos são conferidos por um teste: um exemplo errado ensinaria o erro a todo agente. */
export const EXEMPLOS = {
  blocos: [
    { tipo: 'texto', html: '<p>Resultados do trimestre</p>', estilo: { negrito: true, tamanho: 24 } },
    { tipo: 'texto', html: '<p>Vendemos <strong>65</strong> unidades.</p><ul><li>Março foi o melhor mês</li></ul>', estilo: { tema: 'azul', recuo: 16 } },
    { tipo: 'codigo', r: 'vendas <- c(10, 20, 35)\nbarplot(vendas)', mostrarCodigo: false, mostrarResultado: true, executar: true, tempoLimite: 30 },
    { tipo: 'codigo', r: 'summary(cars)', aparencia: 'cartao', titulo: 'Resumo dos dados' },
    { tipo: 'tabela', linhas: [['Mês', 'Vendas'], ['Janeiro', '10'], ['Fevereiro', '20']], alinhamentos: ['left', 'right'] },
    { tipo: 'imagem', arquivo: 'imagens/logo.png', descricao: 'Logo da escola', larguraPorcento: 40, legenda: 'Figura 1' },
  ],
  livre: { tipo: 'forma', forma: 'retangulo', cantos: 10, opacidade: 100, estilo: { fundo: '#1f5fbf' }, moldura: { x: 0, y: 0, largura: 210, altura: 60, alturaAutomatica: false }, camada: 1 },
  edicoes: [
    { acao: 'mudar_documento', titulo: 'Relatório de vendas', pagina: { tamanho: 'A4', rodape: { numero: true, titulo: true, data: false } } },
    { acao: 'inserir_bloco', bloco: { tipo: 'texto', html: '<p>Introdução</p>', estilo: { negrito: true, tamanho: 21 } } },
    { acao: 'inserir_elemento', nome: 'cartao-de-indicador', campos: { rotulo: 'Total', valor: '65', descricao: 'unidades' }, bloco: { largura: 'meia' } },
    { acao: 'inserir_secao', modo: 'livre', fundo: '#f4f5f7' },
  ],
  elemento: {
    rotulo: 'Painel de vendas', largura: 640, altura: 420, fundo: '#f3f5f7', cor: '#17181a',
    pecas: [
      { peca: 'Título', x: 24, y: 20, exemplo: { titulo: 'Vendas do trimestre' } },
      { peca: 'Indicador', x: 24, y: 72, exemplo: { rotulo: 'Total', valor: '65', variacao: '+12%' }, estilo: { background: '#ffffff' } },
      { peca: 'Gráfico de barras', x: 230, y: 80, largura: 380, exemplo: { dados: 'Janeiro | 10\nFevereiro | 20\nMarço | 35' } },
      { peca: 'Tabela', x: 24, y: 220, largura: 590, exemplo: { tabela: 'Mês\tVendas\nJaneiro\t10\nFevereiro\t20\nTotal\t30' }, opcoes: ['total', 'listras'] },
    ],
  },
} as const;

const pecas = PECAS.map(p => {
  const opcoes = Object.keys(OPCOES[p.nome] ?? {});
  return `- ${p.nome}${p.largura ? ` (${p.largura} px de largura${p.altura ? ` por ${p.altura}` : ''})` : ''}: ${camposDoHtml(p.html).join(', ') || 'sem campos'}${opcoes.length ? `; opções: ${opcoes.join(', ')}` : ''}`;
}).join('\n');

export const GUIA = {
  design: DESIGN,
  desenhar: DESENHAR,

  projeto: `# Documento

Um projeto tem seções (páginas), e cada seção tem blocos. Uma seção em \`fluxo\` corre de uma folha para outra, como em um editor de texto. Uma seção \`livre\` é uma folha só, com cada bloco em uma posição.

## Blocos
${EXEMPLOS.blocos.map(json).join('\n')}

- texto: \`html\` com p, strong, em, u, s, ul, ol, li, a e br. Um título é um texto com \`estilo.tamanho\` maior.
- codigo: \`r\` é o código. Com \`executar: false\`, ele só aparece escrito. \`tempoLimite\` é 10, 30 ou 60 segundos. Não use install.packages() no documento.
- tabela: a primeira linha é o cabeçalho. Para uma tabela que vem de uma conta, devolva um data.frame em um elemento de função.
- imagem: \`arquivo\` é o caminho dentro da pasta do projeto. Ponha a imagem lá com importar_imagem.
- \`largura: "meia"\` põe dois blocos seguidos lado a lado. Só vale em fluxo.

## Estilo de um bloco
tema (branco, azul, verde ou amarelo), fundo, cor, fonte, tamanho (6 a 160), entrelinha (0.8 a 2.4), espacamento entre as letras (-0.1 a 1, em partes do tamanho), alinhamento (left, center, right ou justify), peso (100 a 900), negrito, italico, sublinhado, riscado, recuo (0 a 40), borda (true ou 0 a 40), tamanhoCodigo (8 a 24).
Cor e fundo aceitam cor de CSS, e fundo aceita gradiente.
Fontes: ${FONTES_DO_APP.map(f => f.nome).join(', ')}. Sem fonte, sai Times New Roman. Os pesos de cada uma estão em guia, assunto desenhar.

## Página
tamanho (A4, A5, A3, Carta ou Ofício), orientacao (retrato ou paisagem), margemVertical e margemLateral (5 a 50 mm), rodape { numero, titulo, data }, cabecalho { texto, numero }, fundo, primeiraPagina.

## Seção livre
As medidas são milímetros a partir da borda da folha, com uma casa. A folha A4 em retrato tem 210 por 297. Sem \`moldura\`, o RDarter escolhe um lugar vazio. Com \`alturaAutomatica: true\`, a altura segue o conteúdo; imagem e forma exigem false. Maior \`camada\` fica na frente. O bloco \`forma\` só existe aqui: retangulo, oval ou linha.
${json(EXEMPLOS.livre)}

## Edições
${json(EXEMPLOS.edicoes)}

- O RDarter cria o id do bloco e devolve em \`novos\`, na ordem dos pedidos.
- Lugar: \`depois_de\` ou \`antes_de\` com o id de um bloco, ou \`secao\` para o fim dela. Sem nada, vai para o fim do documento.
- mudar_bloco { id, mudancas }: só o que você mandar muda. \`estilo\`, \`campos\`, \`valores\` e \`moldura\` se juntam ao que existe, e null tira a propriedade.
- Páginas prontas: inserir_pagina { de: "proposta/2", conteudo, cor, depois_de }, desenhar_pagina { clima, cor, fundo, cabecalho, partes, depois_de } (guia design), preencher { secao, conteudo } com as chaves que ler_projeto mostra, mudar_cores { destaque, papel, tinta }. Aqui, \`depois_de\` é o id de uma seção.
- mover_bloco { id, e o lugar }, remover_bloco { id }, mudar_secao { id, mudancas: { fundo, rodape } }, remover_secao { id }.
- Mande em \`marca\` a que ler_projeto devolveu: se a pessoa mudou o documento nesse meio tempo, nada é gravado e você lê de novo.`,

  elementos: `# Elementos

Um elemento é uma peça visual que fica na biblioteca e entra em qualquer documento com inserir_elemento. O que muda a cada uso é um campo, escrito \`{{nome}}\` no HTML.

## Por peças
É o mesmo que a pessoa faz ao arrastar na tela Criar elemento. Ela consegue abrir o resultado e continuar com o mouse. As medidas são px do desenho, e o elemento inteiro acompanha a largura do bloco: 640 de largura ocupa a página toda.
${json(EXEMPLOS.elemento)}

Peças e campos de cada uma:
${pecas}

- \`exemplo\` usa o nome do campo da peça. Em uma peça repetida, o RDarter põe um número no campo (\`valor_2\`): veja os nomes na resposta.
- \`estilo\` são propriedades de CSS só daquela peça. Deixe espaço entre as peças: elas não se empurram.
- Código R é o lugar em que o código e o resultado aparecem no documento. Só cabe um por elemento, e o campo dele se chama codigo_r.

## Por HTML e CSS
Mande \`html\` e \`css\`. Não há JavaScript, nem endereço da internet: imagem vai em data:. O elemento fica isolado, então o CSS não afeta o resto da página. Um campo pode virar mais que texto:
- \`<table data-tabela="{{tabela}}"></table>\`: uma linha por linha, com as colunas separadas por tabulação. Aceita data-total, data-listras e data-sem-cabecalho.
- \`<ul data-lista="{{itens}}"></ul>\`: um item por linha. "destaque | texto" põe o começo em destaque, e "[x] feito" ou "[ ] falta" vira caixa de marcar.
- \`<div data-barras="{{dados}}"></div>\`: "nome | número" por linha.
- \`<i data-largura="{{progresso}}"></i>\`: a porcentagem vira a largura.
- \`<div data-quadro>\` com as peças dentro deixa a pessoa arrastar cada uma.

A resposta de salvar_elemento traz a imagem e, em \`corrigir\`, os problemas de medida. Os exemplos daqui mostram o formato. O desenho é seu: leia o assunto desenhar.`,

  itens: `# Funções em R na biblioteca

Um elemento de tipo funcao é uma função em R. Cada parâmetro com valor padrão vira um ajuste no painel do bloco: texto, número, cor ("#1f5fbf"), chave (TRUE ou FALSE) ou lista (c("a", "b")). O comentário ao lado do parâmetro é o nome do ajuste, e [2 a 14] são os limites. Um parâmetro sem valor recebe uma variável do documento, com o mesmo nome.
A função termina com um desenho (base, grid ou ggplot2), um texto, um data.frame ou estas funções de apoio: caixa(titulo, ..., cor), html(codigo, css) e juntar(...).

${EXEMPLOS_DE_ITEM.slice(0, 3).map(e => '```r\n' + e.r + '\n```').join('\n')}

Salve com salvar_elemento { "tipo": "funcao", "rotulo": "...", "r": "...", "icone": "grafico", "exemplo": { "dados": "data.frame(...)" } }. O \`exemplo\` é o código R de cada parâmetro sem valor: serve só para a imagem que vem na resposta. No documento, inserir_elemento recebe os ajustes em \`campos\`, com o nome de cada parâmetro.`,
} as const;
export type AssuntoDoGuia = keyof typeof GUIA;
