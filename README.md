<p align="center">
  <a href="docs/capa/rdarter.pdf"><img src="docs/imagens/capa.webp" alt="O editor do RDarter com um cartaz em preto e branco aberto: uma mão em malha segura o ícone do RDarter, um bloco partido por um dardo vermelho, com a frase O RDarter põe o mundo dos seus dados na palma da sua mão. Aos lados, uma ficha técnica, uma revista, um relatório de campo e um cartaz feitos com R." width="100%"></a>
</p>

<p align="center">
  <b>O editor visual para documentos com R.</b><br>
  Arraste os blocos, rode o código na própria página e gere o PDF.<br>
  Até um livro de 300 páginas abre em menos de um segundo.
</p>

<p align="center">
  <a href="docs/guia-de-uso.md">Guia de uso</a> &nbsp;·&nbsp;
  <a href="docs/agentes-de-ia.md">Agentes de IA</a> &nbsp;·&nbsp;
  <a href="#instalação">Instalação</a> &nbsp;·&nbsp;
  <a href="docs/desenvolvimento.md">Desenvolvimento</a> &nbsp;·&nbsp;
  <a href="https://github.com/DaniloLopes7/Rdarter/issues">Relatar um problema</a>
</p>

<p align="center">
  <a href="https://github.com/DaniloLopes7/Rdarter/releases/latest"><img src="https://img.shields.io/github/v/release/DaniloLopes7/Rdarter?style=flat-square&label=baixar&labelColor=3b4048&color=2ea44f" alt="Baixar a versão mais nova"></a>
  <img src="https://img.shields.io/badge/Linux_e_Windows-3b4048?style=flat-square" alt="Linux e Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-3b4048?style=flat-square&labelColor=3b4048" alt="Licença MIT"></a>
</p>

<br>

O RDarter é um app de computador para quem analisa dados com R e precisa entregar um documento bem-feito: estudantes, professores e analistas. Texto, tabelas, imagens, gráficos e código ficam na mesma página, e você vê o resultado enquanto monta.

<br>

## Cada coisa no lugar que você quiser

Use a página **em fluxo** para relatórios e artigos: os blocos ficam um abaixo do outro, e o texto continua na folha seguinte. Use a página **livre** para capas, painéis e cartazes: você posiciona cada peça em milímetros, com guias, camadas e grupos. O mesmo documento pode ter os dois tipos.

<img src="docs/imagens/livre.webp" alt="Página livre com um relatório de risco de uma carteira de ações: histograma dos resultados diários, código R e correlação entre as bolsas. O título está selecionado, e o painel mostra a posição e o tamanho dele." width="100%">

<br>

## O R roda enquanto você escreve

Pare de digitar, e o RDarter testa o código a partir do bloco alterado. Se algo falhar, ele marca a linha e mostra a mensagem do R ali mesmo. Um bloco que demora demais é interrompido sem travar o app.

<img src="docs/imagens/codigo.webp" alt="Relatório de qualidade com o código R, o resultado e o gráfico lado a lado. No bloco seguinte, a linha 2 está marcada em vermelho, com a mensagem: objeto 'testes' não encontrado." width="100%">

<br>

## O código vai junto no PDF

Mostre no documento o código, o resultado e o gráfico. Quem lê vê de onde veio cada número, e a caixa do código segue o seu desenho.

<img src="docs/imagens/pdf.webp" alt="Página de um PDF feito no RDarter, com o título Previsão de demanda. Embaixo, lado a lado, o código R com o resultado 0.105, o gráfico da previsão e o indicador de mais 10,5% de passageiros." width="100%">

<br>

## Crie os seus elementos

Arraste indicadores, gráficos, tabelas e textos para montar uma peça sua, ou escreva o HTML e o CSS dela. O elemento fica guardado para usar em qualquer documento, e você só troca o conteúdo dos campos.

<img src="docs/imagens/elemento.webp" alt="Tela de criar elemento com um cartão preto de resultado do trimestre. O gráfico de barras está selecionado, com as peças prontas à esquerda, os dados dele à direita e o HTML embaixo." width="100%">

<br>

## Rápido até em um livro inteiro

O RDarter abre documentos longos, com muito código, sem travar. Ele mantém na tela só as páginas perto da que você está vendo e prepara as próximas enquanto você rola. Escrever na página 85 é tão leve quanto na primeira.

<img src="docs/imagens/livro.webp" alt="Manual de análise com 160 páginas e 1.600 blocos aberto na página 85, com um gráfico de regressão feito em R e nenhum erro" width="100%">

Medimos com um livro de verdade: 1.529 blocos, mais de 900 deles com resultado do R, e 302 páginas no PDF.

| O que você faz | Tempo |
|:--|:--|
| Abrir o livro e ver a primeira página | **0,3 segundo** |
| Escrever em qualquer página | normalmente menos de **10 milésimos de segundo** por tecla |
| Montar a prévia das 302 páginas | **14 segundos**, sem travar a janela |

<sub>Computador com 14 núcleos e 16 GB de memória, no Ubuntu. Simulando um processador quatro vezes mais lento, o livro abre em 0,6 segundo.</sub>

<br>

## Confira antes de entregar

A Prévia mostra as páginas com os resultados e permite mudar papel, margens e rodapé. Na hora do PDF, o RDarter roda todo o código de novo em uma sessão limpa. Se um conteúdo não couber, ele avisa antes.

<img src="docs/imagens/previa.webp" alt="Prévia de um relatório de previsão de demanda com três páginas deitadas, e opções de papel, margens e rodapé" width="100%">

<br>

## Claro ou escuro, a folha não muda

Escolha o tema claro, o escuro ou o mesmo do seu sistema. Só a interface muda: a folha continua com as cores que vão sair no PDF.

<img src="docs/imagens/escuro.webp" alt="Editor no tema escuro com uma página clara: um estudo clínico com 228 pacientes, com curvas de sobrevida, código R e a razão de risco" width="100%">

<br>

## 40 modelos para começar

Balanço anual, proposta comercial, relatório de obra, pesquisa de mercado, painel de indicadores, artigo com dados e outros, em pé e deitados. Troque os textos e os números, mude as cores e tire ou repita páginas: tudo é editável, e os gráficos são feitos em R. A imagem mostra páginas de onze modelos, com dados fictícios.

<img src="docs/imagens/galeria.webp" alt="Páginas de onze modelos do RDarter, entre elas: resultados do semestre, relatório de pesquisa, 365 dias de pedidos em um gráfico circular, painel com seis medidores, relatório de obra, relatório financeiro e proposta técnica" width="100%">

<br>

## Peça a uma IA, e o documento sai pronto

Ligue a opção nas **Configurações** e peça no Claude Code, no Codex, no Cursor ou em outro programa que aceite MCP. A IA cuida do conteúdo: preenche um dos modelos ou diz o que vai em cada página. O RDarter cuida do visual: medidas, letras, cores e gráficos. O resultado é um projeto comum, que você abre e edita.

<img src="docs/imagens/ia.webp" alt="Dois pedidos e as páginas que a IA entregou: um relatório de leitura para a reunião de pais de uma escola, com 6 páginas em 65 segundos, e uma proposta comercial, com 4 páginas em 68 segundos" width="100%">

Funciona até com uma IA pequena. As páginas acima são do Claude Haiku, sem retoque, com dados fictícios. A IA lê cerca de 4 mil tokens antes de começar, um terço do que lia na versão anterior. Veja [como ligar e quais são os limites](docs/agentes-de-ia.md).

<br>

## Feito para o trabalho do dia a dia

| Recurso | O que faz |
|:--|:--|
| **Documentos longos** | Centenas de páginas e de blocos de código abrem sem travar, e a lista **Estrutura** leva direto a qualquer um. |
| **Abre o que você já tem** | Importa arquivos `.R`, `.Rmd` e `.qmd` sem alterar o original. |
| **Não prende o seu trabalho** | Salva em PDF, Word, página da web, imagens ou `.qmd`, para você continuar no RStudio ou no Quarto. |
| **Elementos seus** | Monte peças arrastando tabelas, indicadores, gráficos e textos. Se preferir, escreva HTML e CSS ou uma função em R. |
| **Código com a sua cara** | Desenhe a caixa em que o código e o resultado aparecem no documento. |
| **Agentes de IA** | Claude Code, Codex, Cursor e outros montam documentos com você. A opção começa desligada. Veja [como funciona](docs/agentes-de-ia.md). |
| **Letras** | 29 fontes, e você pode importar a sua. Cada campo de um elemento pode ter a própria fonte. |
| **Recentes à mão** | Os quatro últimos documentos ficam na barra lateral, e uma busca encontra os outros. |
| **Vários papéis** | A4, A5, A3, Carta e Ofício, em retrato ou paisagem. |
| **Teclado completo** | Desfazer, duplicar, alinhar e mover com precisão de 0,1 mm. |
| **Proteção contra código desconhecido** | Pergunta antes de rodar o R de um projeto que veio de fora. |

<br>

## Instalação

| Sistema | Baixe |
|:--|:--|
| Ubuntu e Debian | [Instalador `.deb`](https://github.com/DaniloLopes7/Rdarter/releases/latest/download/RDarter-linux-amd64.deb) |
| Windows | [Instalador `.exe`](https://github.com/DaniloLopes7/Rdarter/releases/latest/download/RDarter-win-x64.exe) |
| Outras distribuições Linux | [`.AppImage`](https://github.com/DaniloLopes7/Rdarter/releases/latest/download/RDarter-linux-x86_64.AppImage), se o sistema permitir o isolamento de segurança do app |

Os links baixam sempre a versão mais nova. O que mudou em cada uma está na [página de versões](https://github.com/DaniloLopes7/Rdarter/releases/).

> [!IMPORTANT]
> O RDarter ainda é beta e foi testado no Ubuntu e no Windows. O instalador do Windows não tem assinatura digital, então o sistema pode mostrar um aviso ao abrir. Encontrou um problema? [Conte para nós](https://github.com/DaniloLopes7/Rdarter/issues).

Você também precisa do [R](https://cran.r-project.org) com os pacotes `knitr`, `evaluate`, `callr` e `jsonlite`. Na primeira abertura, o RDarter confere o que falta e ajuda a instalar os pacotes.

Para rodar a partir do código, use o Node 22 ou mais novo:

```bash
git clone https://github.com/DaniloLopes7/Rdarter.git
cd Rdarter
npm install
npm run build && npm start
```

No Ubuntu 24.04 ou mais novo, há [um passo a mais](docs/desenvolvimento.md#o-que-é-preciso) para liberar a proteção do app. Para gerar o PDF a partir do código, instale também o [Pandoc](https://pandoc.org/installing.html).

<br>

## Pela linha de comando

Os mesmos projetos rodam sem abrir janela, o que serve para automatizar relatórios:

```bash
npx rdarter testar projeto.json          # resultado de cada bloco, em JSON
npx rdarter pdf projeto.json saida.pdf   # gera o PDF
npx rdarter mcp                          # servidor para agentes de IA
```

<br>

## Participe

Achou um problema ou tem uma ideia? [Abra uma issue](https://github.com/DaniloLopes7/Rdarter/issues) e conte o que aconteceu. Para mexer no código, comece pelo [guia de desenvolvimento](docs/desenvolvimento.md).

## Licença

O RDarter é livre, sob a [licença MIT](LICENSE). Os programas que acompanham o instalador, como o Pandoc, têm licenças próprias.
