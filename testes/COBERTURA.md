# Cobertura

Liga cada critério de aceite das telas e cada caso previsto ao teste que o confere. Os números são os da especificação interna do projeto. O que não tem teste automático aparece no fim, com o motivo.

- `npm test` roda `testes/{nucleo,editor,app,r}` (vitest).
- `npm run test:interface` constrói o app e roda `testes/interface` (Playwright): `navegador` e `desempenho` usam o Chrome com a ponte de memória; `app` abre o Electron de verdade.
- No fim da execução, a suíte repete a lista de testes que não rodaram e a de defeitos conhecidos, com o motivo.

## Critérios das telas

| Critério | Teste |
|---|---|
| 4.2 Sem R, chega ao editor sem terminal | `interface/ambiente` "sem R: instala o R, os pacotes e chega ao editor" (instalação simulada; ver "Sem teste automático") |
| 4.2 Com tudo instalado, a tela não aparece | `interface/ambiente` "com tudo instalado, abre em Projetos" |
| 4.2 Fechar no meio retoma do passo que faltava | `interface/ambiente` "retoma do passo que faltava" |
| 4.3 Continuar em menos de 1 s com 50 blocos | `interface/projetos` "Continuar com 50 blocos abre em menos de 1 segundo" |
| 4.3 Duplicar, excluir e desfazer no projeto aberto | `interface/projetos` "duplicar leva o que ainda não foi gravado", "excluir o aberto troca o documento"; `app/electron/projetos` "duplica e exclui para a lixeira" |
| 4.3 Situação da lista igual à do editor | `interface/projetos` "mostra a situação do último teste"; `interface/app` "do documento em branco ao PDF" |
| 4.4 Digitar não trava com 100 blocos | `interface/desempenho` "digitar com 100 blocos" |
| 4.4 O cursor não pula | `interface/documento` "digitar no meio não move o cursor" |
| 4.4 Desfazer restaura conteúdo, ordem e estilo | `interface/documento` "digitação seguida é um passo", "pela alça muda a ordem", "menu do bloco"; `editor/documento` |
| 4.4 Bloco inserido fica visível | `interface/documento` "o bloco novo entra depois do selecionado, já selecionado e à vista" |
| 4.5 18 mm na tela, 18 mm no PDF | `interface/app` "página livre: o que está em 18 × 113 mm" |
| 4.5 Arrastar com 60 blocos | `interface/desempenho` "arrastar com 60 blocos" |
| 4.5 Fluxo, livre e desfazer: documento idêntico | `interface/livre` "em fluxo, livre e desfazer" |
| 4.5 Mouse tem caminho por teclado ou painel | `interface/livre` grupo "teclado"; `interface/documento` "só com o teclado"; `interface/cor` "só com o teclado"; `interface/acessibilidade` |
| 4.5 Nada cortado sem aviso | `interface/livre` grupo "quando não cabe" |
| 4.7 Importado aparece aqui e na barra sem reiniciar | `interface/elementos` "HTML solto na janela"; `interface/app` "importar HTML com CSS, JSON e imagem" |
| 4.7 Excluir elemento não altera documento | `interface/elementos` "excluir em uso não muda o documento" |
| 4.8 Prévia em menos de 50 ms por tecla | `interface/desempenho` "a prévia do elemento responde" |
| 4.8 Controle altera só a propriedade dele | `interface/elementos` "um controle muda só a propriedade dele" |
| 4.8 Elemento sai no PDF igual à prévia | Em parte: `interface/app` "casos difíceis em um PDF" confere cor, largura e texto; `r/documento` confere os elementos dos exemplos |
| 4.8 CSS do elemento não vaza | `interface/elementos` "HTML solto na janela"; no PDF, `interface/app` "casos difíceis em um PDF" |

As telas 4.6 e 4.9 a 4.13 não têm critério próprio. O comportamento delas está em `interface/documento` (corrigir erro, avisos), `interface/cor`, `interface/previa-pdf`, `interface/ambiente` (configurações) e `interface/acessibilidade`.

## Casos previstos

| Caso | Teste |
|---|---|
| Código com crases triplas | `interface/app` "casos difíceis em um PDF"; `nucleo/json-para-qmd` |
| Campo com `<script>` ou `<b>` | `interface/elementos` "Inserir leva ao documento"; `editor/elementos` "escapa o valor do campo"; no PDF, "casos difíceis em um PDF" |
| Elemento com `p { color: red }` | `interface/app` "casos difíceis em um PDF" |
| Erro na última linha de 30 | `interface/documento` "erro na última linha de 30" (R simulado); `r/sessao` "erro em cada posição" (R real) |
| Aba, aspas, acento e emoji no título | Aspas, acento e emoji: "casos difíceis em um PDF". Aba: `nucleo/pagina-css` |
| Tabela de 200 linhas | `r/documento` "livre, fluxo de várias folhas com tabela de 200 linhas, e livre" |
| Gráfico em meia página | `interface/app` "casos difíceis em um PDF" |
| Projeto da versão 1 | `nucleo/migrar`; `app/projetos` "só migra ao abrir e guarda o original" |
| Bloco livre a 18 × 113 mm | `interface/livre` "o tamanho verdadeiro na folha"; `interface/app` "página livre" |
| Livre, fluxo de três folhas, livre | `r/documento` "livre, fluxo de várias folhas" |
| Texto que cresce em moldura fixa | `interface/livre` "texto que cresce avisa em todos os lugares, antes de gerar" |
| Gráfico em moldura de 30 × 25 mm | `r/sessao` "vários gráficos, gráfico pequeno" (editor); `r/compilar` "o PDF tem o mesmo código, a mesma saída" (PDF) |
| Mover, desfazer e refazer 20 vezes | `interface/livre`; `nucleo/historico` |
| Livre para fluxo com códigos fora da ordem visual | `interface/livre` "livre para fluxo pergunta por causa das formas"; `nucleo/historico` |
| A4, A5 e A4 com página livre | `interface/previa-pdf` "A4, A5 e A4"; `nucleo/historico` |
| Esc no meio do arraste | `interface/documento`, `interface/livre` e `interface/cor` |
| Editar durante o teste | `interface/documento` "o resultado de um código que mudou"; `app/r-sessao` "ignora respostas antigas" |
| Fechar durante a gravação | `interface/app` "o app morre no meio da digitação"; `app/projetos` "preserva JSON truncado" |

## Defeitos da revisão independente

Cada um tem um teste que falhava antes da correção.

| Defeito | Teste |
|---|---|
| Fechar a janela perdia o elemento por salvar | `editor/revisao` "fechar a janela com um elemento por salvar"; `interface/revisao` "fechar a janela" |
| Aviso automático encerrava o Desfazer e apagava o projeto | `editor/revisao` "aviso automático e Desfazer", "sem o R"; `interface/revisao` "sem o R, excluir o projeto aberto" |
| Configurações recusadas depois de escolher outro R | `editor/revisao` "escolher outro R" |
| Imagem salva como elemento não existia em outro projeto | A opção saiu para imagens: `editor/revisao` "Salvar como elemento"; `interface/revisao` "imagem em página" |
| Prévia com o PDF da versão desfeita | `editor/previa` "desfazer durante a montagem" |
| "Usar a do disco" apagava o aviso "Não cabe" | `interface/revisao` "Usar a do disco" |
| Resultado antigo sem marca; R rodando com o teste automático desligado | `editor/revisao` "Testar enquanto escrevo desligado"; `interface/revisao` "teste automático desligado", "página livre com o teste desligado" |
| Backspace no painel excluía o bloco | `editor/revisao` e `interface/revisao` "Backspace" |
| Saída da versão desfeita como atual | `editor/revisao` "desfazer um código" |
| "Salvando…" preso depois do Esc no arraste | `editor/revisao` "gravação durante um arraste cancelado" |

## Níveis de teste

| Nível | Situação |
|---|---|
| Núcleo, R, Interface | Cobertos pelas pastas de mesmo nome |
| PDF comparado com imagens de referência, em cada papel | Parcial: ver abaixo |
| Ponta a ponta, em Linux e Windows | Linux: `interface/app`. Windows: ver abaixo |

## Sem teste automático

| O quê | Por quê | Como conferir |
|---|---|---|
| Instalar o R e os pacotes de verdade | Muda o computador, precisa de internet e de senha | À mão, em um computador limpo, antes de cada versão |
| Windows | A suíte só roda no Linux desta máquina | Rodar `npm run test:interface` e o instalador no Windows |
| Instalador AppImage, deb e NSIS | A suíte abre o app construído, e não o instalado | Instalar e gerar um PDF |
| Conta-gotas na tela | O Chrome de teste não captura a tela; o teste usa uma classe simulada | Abrir o app e capturar uma cor |
| Imagens de referência do PDF por papel | O projeto não tem essas imagens. Os testes conferem posição, texto, cor e número de folhas em A4 e, em outro papel, só a medida da folha e o texto (`interface/app` "A5 em paisagem") | Gerar cada papel e olhar as páginas |
| Leitor de tela de verdade | Os testes conferem os nomes na árvore de acessibilidade do Chrome, e não a fala | Usar o Orca ou o NVDA |
