# Guia de uso do RDarter

O RDarter monta documentos com texto, tabelas, gráficos e código R, e gera o PDF.

## Primeiro uso

Na primeira abertura, o app confere se o R e os pacotes estão instalados.

- **R já instalado:** o app o encontra sozinho. Se não encontrar, escolha **Já tenho o R** e aponte o programa `Rscript`.
- **Faltam pacotes:** escolha **Instalar os pacotes**. O app os baixa para a sua pasta pessoal.
- **Sem R:** **Instalar o R** usa o programa `rig`. Se ele não estiver no computador, instale o R pela [página oficial](https://cran.r-project.org) e volte ao app.

Sem o R, você consegue montar o documento, mas não roda códigos nem gera o PDF.

## Abrir um arquivo

Em **Projetos**, clique em **Abrir arquivo**. Escolha `projeto.json` para continuar um projeto. Se escolher um arquivo `.R`, `.Rmd` ou `.qmd` de até 5 MB, o RDarter cria um projeto novo. O arquivo original fica intacto.

- Em um script `.R`, cada seção como `# Vendas ----` vira um título seguido de código. Sem seções, todo o script fica em um bloco.
- Para `.Rmd` e `.qmd`, o app usa o Pandoc. Confira os títulos, as tabelas, as imagens e os blocos de R. Fórmulas, notas e código no meio do texto ficam como texto.
- Deixe as imagens e os dados na pasta do arquivo ou em subpastas. Por exemplo, `read.csv("dados/vendas.csv")` faz o app copiar a planilha para a mesma subpasta do projeto novo. O limite total é de 200 MB. O app não baixa imagens da internet. Leia os avisos de importação para conferir o que ficou de fora.

Se aparecer a pergunta de confiança, escolha **Abrir sem rodar** para revisar o código primeiro. O app volta a perguntar quando você reabre o projeto. Só confirme se conhecer a origem do código e confiar nele. **Cancelar** não cria o projeto.

## Escolher um modelo

Em **Projetos**, escolha um grupo e depois um cartão. Pelo teclado, use **Tab** para chegar ao botão e **Enter** ou **Espaço** para escolher.

- **Básicos** tem Em branco e 12 modelos, como Relatório mensal, Análise de vendas, Artigo com dados e Orçamento.
- **Profissionais** tem 17, como Balanço anual, Proposta comercial, Resultados do semestre, Pesquisa de mercado e Relatório técnico.
- **Artísticos** tem 11, como Panorama de dados, Vagas vazias, Séries no tempo, Lançamento de produto e Estudo de campo.

O cartão mostra a primeira página e diz quantas o modelo tem. Você pode ver os modelos sem o R instalado. Cada escolha cria uma cópia independente, com as fotos dentro da pasta do projeto. Ao trocar os dados de exemplo no código, revise também os textos, tabelas e indicadores preenchidos à mão.

## Recentes e tema

A barra lateral mostra os quatro últimos documentos que você abriu. Com mais de quatro, **Ver todos** abre a lista completa, com busca.

O botão no pé da barra troca entre o tema claro e o escuro. Em **Configurações**, **Aparência**, você também pode deixar o tema igual ao do sistema. O tema não muda a folha nem o PDF.

## Montar um documento

1. Em **Projetos**, escolha um modelo ou **Novo documento**.
2. Clique em um item da **Paleta** ou arraste-o para a página.
3. Clique em um bloco para editá-lo. As opções dele aparecem à direita.
4. O app grava sozinho. O cabeçalho mostra se está salvo.

Cada página tem um de dois modos:

- **Em fluxo:** os blocos ficam um abaixo do outro, e o texto passa para a folha seguinte quando enche a página.
- **Livre:** você põe cada bloco onde quiser, em milímetros. Serve para capas, painéis e cartazes.

### Cores

O seletor de cor vale para blocos, textos e formas. **Redefinir** tira a cor ou o gradiente que você escolheu e volta ao que era antes. Para mudar a cor de uma página, use o círculo na barra dela. Para mudar a de todas, use **Cor das folhas** em **Prévia**.

### Fontes

Clique em **Fonte**, no painel do texto, para ver a lista com amostras e buscar pelo nome. **Importar fonte…** aceita arquivos TTF, OTF, WOFF e WOFF2. A fonte é copiada para a pasta do projeto e vai junto quando você compartilha a pasta. Confira se a licença dela permite isso.

### Modelos de página

Para guardar uma página, clique em **Salvar página como modelo**, na barra dela. Para usar, clique em **Página de um modelo**, embaixo da última página.

## Código R

Os blocos rodam na ordem do documento, e as variáveis passam de um para o outro. O app testa sozinho quando você para de escrever, a partir do bloco alterado. O botão **Testar** roda tudo do início.

- **Erro:** a linha com problema fica marcada, com a mensagem do R. Um erro impede a geração do PDF.
- **Demora:** um bloco que passa do tempo limite é interrompido. O limite pode ser mudado no painel do bloco.
- **Cartão:** no painel do código, a opção **Cartão** junta código e resultado em uma caixa com título, cada resultado embaixo da linha que o gerou.
- **Tabelas do `kable`:** aparecem como texto na tela e na Prévia, e como tabela no PDF.

## Elementos

Elementos são peças prontas, como uma caixa de destaque. Use as que vêm com o app, crie outras arrastando, escreva HTML e CSS ou importe arquivos.

### Criar arrastando

1. Clique em **Criar elemento**. À esquerda ficam as peças: textos, tabela, indicador, gráfico de barras, progresso, aviso, linha do tempo, lista de verificação, assinatura, código R, formas e imagem.
2. Arraste uma peça para a prévia, ou clique nela.
3. Arraste a peça para mudar o lugar e puxe as alças para mudar o tamanho. As guias ajudam a alinhar. `Ctrl` solta das guias, e `Shift` mantém a linha reta.
4. Com a peça escolhida, mude à direita o conteúdo, a posição, as cores e a letra.
5. Clique em **Salvar elemento**.

O elemento inteiro acompanha a largura do bloco no documento. Puxe a borda de baixo do quadro para mudar a altura.

O código em HTML e CSS muda junto com o que você arrasta, e o contrário também vale. Para usar o mouse em um elemento antigo, abra-o e clique em **Posicionar livremente**.

### Tabelas e dados

Escolha a peça **Tabela** e preencha a grade à direita. Você pode colar direto do Excel ou do LibreOffice: a tabela cresce sozinha. Há opções para o cabeçalho, a linha de total e as linhas alternadas.

No **Gráfico de barras**, escreva um item por linha, como `Janeiro | 120`. Em listas de verificação, `[x]` marca o que já foi feito.

### Caixas para o código R

A peça **Código R** é o lugar em que o código aparece. Desenhe em volta dela a caixa que quiser e salve. No documento, ela funciona como o bloco de código comum: tem **Executar**, e o resultado e os gráficos saem dentro da caixa.

Para pôr em uma caixa um código que já existe, escolha **Minha caixa** no painel dele. Se você ainda não tem nenhuma, o app abre a tela de criação, e **Salvar e usar** volta com a caixa em volta do seu código.

### Campos

Cada texto de uma peça é um campo, que muda a cada uso. No HTML, escreva `{{titulo}}` para criar um. O botão **Aa** ao lado do campo escolhe uma fonte só para ele. No painel do documento, o mesmo botão muda a fonte apenas naquele uso.

### Itens feitos com R

Se você sabe R, crie os seus próprios elementos com ele. Clique em **Criar elemento**, escolha **Função em R**, escreva uma função e veja o resultado na hora. Cada parâmetro vira um ajuste no painel:

```r
definicao <- function(
  titulo = "Definição",
  texto = "Média é a soma dos valores\ndividida pela quantidade deles.",
  cor = "#1f5fbf"
) {
  caixa(titulo, texto, cor = cor)
}
```

- **Texto, número, cor, `TRUE` e listas com `c("a", "b")`** viram o controle certo. Um parâmetro sem valor pede uma variável do documento.
- **`# Rótulo [0 a 12]`** depois de um número dá o nome e os limites do controle.
- **`sorteio = 1L`** cria o botão **Gerar outro**. **`largura`** e **`altura`**, sem valor, recebem o tamanho do bloco em milímetros.
- A função pode terminar com um desenho, um texto, uma tabela (`data.frame`), uma `caixa()` ou várias partes com `juntar()`.

Na biblioteca, **Exportar** grava o item em um arquivo `.R`. Quem importa vê o código antes de ele rodar.

### Cópias

Cada uso guarda uma cópia no documento. Mudar o elemento na biblioteca não altera os outros documentos.

Em um elemento de código, escreva `{{nome}}` onde entra uma variável, como em `barplot({{variavel}})`. O app pergunta o nome dela ao inserir.

## Prévia e PDF

**Prévia** mostra as páginas com os últimos resultados e permite mudar papel, margens e rodapé. **Exportar** abre uma janela para escolher o nome, a pasta e o tipo do arquivo. Depois, o app roda todos os códigos de novo, em uma sessão limpa, e grava o arquivo.

- **PDF:** igual à Prévia.
- **Word (.docx):** texto, código e tabelas continuam editáveis. Páginas livres, elementos e código em **Minha caixa** viram imagem.
- **Página da web (.html):** um arquivo só, que abre em qualquer navegador.
- **Imagens (.png):** uma por página.
- **Quarto (.qmd):** para continuar no RStudio. Este tipo não roda os códigos.

Se já houver um arquivo com o mesmo nome, o app avisa antes de trocar.

Se um conteúdo não couber na moldura ou passar da folha, o app avisa antes de gerar.

## Agentes de IA

Programas como o Claude Code e o Codex podem montar documentos no RDarter com você. A opção começa desligada, em **Configurações**, **Agentes de IA**. Veja [como ligar e quais são os limites](agentes-de-ia.md).

## Projetos de outras pessoas

O código R de um projeto pode ler e apagar arquivos do seu computador. Por isso, o app pergunta antes de rodar um projeto que veio de fora da sua pasta de projetos. Na dúvida, escolha **Abrir sem rodar**.

## Atalhos

| Tecla | O que faz |
|---|---|
| `Ctrl+Z` e `Ctrl+Shift+Z` | Desfaz e refaz |
| `Ctrl+Enter` | Testa todos os blocos |
| `Ctrl+P` | Abre a janela Exportar |
| `Ctrl+D` | Duplica o bloco |
| `Delete` | Exclui o bloco |
| `Alt+↑` e `Alt+↓` | Move o bloco, em página em fluxo |
| `Esc` | Cancela o arraste ou fecha o que estiver aberto |

Em página livre. As setas e o arraste funcionam do mesmo jeito em Criar elemento, em pixels:

| Tecla | O que faz |
|---|---|
| Setas | Movem 1 mm; com `Shift`, 10 mm; com `Alt`, 0,1 mm |
| `Ctrl` ao arrastar | Move sem encaixar |
| `Shift` ao arrastar | Mantém a linha reta |
| `Alt` ao arrastar | Leva uma cópia |
| `Ctrl+C`, `Ctrl+X` e `Ctrl+V` | Copia, recorta e cola |
| `Ctrl+A` | Seleciona tudo da página |
| `Ctrl+G` e `Ctrl+Shift+G` | Agrupa e separa |
| `]` e `[` | Traz para a frente e leva para trás |
