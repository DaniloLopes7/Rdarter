# Agentes de IA

Um agente de IA, como o Claude Code ou o Codex, pode montar documentos no RDarter junto com você. Ele cria projetos, escreve textos, tabelas e código R, desenha elementos, confere as páginas em imagem e exporta o arquivo.

A ligação usa o MCP (Model Context Protocol), o protocolo que esses programas já usam para falar com outros aplicativos.

## Ligar

1. No RDarter, abra **Configurações** e vá até **Agentes de IA**.
2. Ligue **Permitir agentes de IA**. A chave começa desligada.
3. Em **Programa**, escolha o que você usa. O RDarter mostra o texto certo para o seu computador e onde colar.
4. Clique em **Copiar**, cole no lugar indicado e abra o programa de novo.

| Programa | Onde vai |
|---|---|
| Claude Code | Um comando no terminal |
| Claude Desktop | `claude_desktop_config.json` |
| Codex | `~/.codex/config.toml` |
| Cursor | `~/.cursor/mcp.json` |
| VS Code (Copilot) | `~/.copilot/mcp-config.json` |
| Gemini CLI | `~/.gemini/settings.json` |
| Outro | O formato JSON que a maioria aceita |

Para conferir, peça ao agente: "liste os meus projetos do RDarter".

O app não precisa ficar aberto. Vários agentes podem trabalhar ao mesmo tempo, até no mesmo projeto: o RDarter grava uma mudança por vez.

## O que ele pode fazer

| Ferramenta | O que faz |
|---|---|
| `modelos` | Procura entre os 40 modelos e mostra o que preencher em cada página, com o limite de letras |
| `guia` | Ensina ao agente a desenhar uma página sem modelo e os formatos do RDarter, com exemplos |
| `situacao` | Versões do RDarter, do R e dos pacotes |
| `listar_projetos`, `ler_projeto` | Mostram os projetos e o conteúdo de cada um |
| `criar_projeto`, `editar_projeto` | Criam e mudam documentos, com páginas de modelos ou desenhadas. Ou entram todas as mudanças de um pedido, ou nenhuma |
| `testar` | Roda o R e devolve a saída e os erros de cada bloco |
| `ver_paginas` | Uma imagem com todas as páginas, ou só com as que mudaram, e uma revisão do que corrigir e melhorar |
| `exportar` | Gera PDF, Word, página da web, imagens ou `.qmd` |
| `importar_imagem` | Copia uma imagem para o projeto |
| `listar_elementos`, `ler_elemento` | Mostram a sua biblioteca |
| `salvar_elemento`, `ver_elemento` | Criam um elemento com peças, HTML e CSS ou função em R, e mostram como ficou, com os problemas de medida |

Com o projeto aberto no app, a mudança do agente aparece em até dois segundos. O aviso tem **Desfazer**, e `Ctrl+Z` também funciona. Se você estiver no meio de uma edição, nada é trocado: ao gravar, o app pergunta qual versão manter.

## Como ele cuida do visual

O agente escreve o conteúdo, e o RDarter cuida das medidas, das letras e das cores. Por isso, até um modelo de IA pequeno chega a um documento bem-acabado. O caminho tem três partes:

1. **Preencher um modelo.** O agente procura entre os 40, escolhe pelo que as páginas mostram e troca textos, números, fotos e cor. Um título comprido demais diminui até caber, e a resposta diz o que ainda é texto do exemplo.
2. **Desenhar uma página.** Se nenhum modelo serve, o agente diz o que vai na página: título, número, gráfico, tabela, lista, etapas, foto. O RDarter monta a página em um de oito estilos e põe uma foto quando sobra muito espaço. Dá para misturar páginas desenhadas e páginas de modelos, que ficam com a mesma cor e a mesma letra.
3. **Olhar e corrigir.** O agente vê todas as páginas em uma imagem só, corrige o que a revisão apontar e exporta.

Um agente que quer ir além também pode criar elementos próprios, com HTML e CSS ou com R.

### Quantos tokens isso gasta

Tudo o que o agente lê antes de começar cabe em cerca de 4 mil tokens, contra 12 mil da versão 0.5. Um modelo inteiro para preencher ocupa até 1.500. Em 25 de dezembro de 2026, medimos quatro documentos de 4 a 6 páginas feitos pelo Claude Haiku. Cada um levou de 36 a 68 segundos, e a IA escreveu de 6 a 14 mil tokens.

Junto com as imagens, `ver_paginas` devolve uma revisão feita com medidas da página pronta:

| Lista | O que aponta |
|---|---|
| Corrigir | Texto cortado ou fora do bloco, textos sobrepostos, letra menor que 7 pontos, pouco contraste, fonte que não vai no PDF, gráfico de fundo branco sobre cor |
| Melhorar | Traço ou desenho encostado em uma palavra, gráfico com a aparência padrão do R, texto sem fonte escolhida, blocos quase alinhados, página com muito espaço vazio, fontes demais, documento montado só com blocos simples, sem nenhum desenho |

A revisão mede, mas não julga se o documento ficou bonito. Ela também não lê o texto que está dentro de uma imagem. Por isso, o agente olha as páginas, e vale você dar a última olhada. O resultado depende do modelo de IA e do seu pedido. Para ajudar, diga quem vai ler, o que essa pessoa precisa lembrar e do que você gosta, como "cara de revista" ou "cores fortes".

Os elementos novos ficam em **Elementos**, com o nome do assunto, e você pode usá-los em outros documentos. Se você já tem um padrão, peça: "use só os meus elementos".

## Limites

- **Código R:** o agente escreve código R e pode rodá-lo com as suas permissões neste computador. O R pode ler e apagar arquivos e acessar a internet. Ligue a chave só para programas em que você confia.
- **Pastas:** as ferramentas só leem e gravam projetos dentro das pastas confiáveis. No começo, a única é `Documentos/RDarter`. Esse limite não vale para o código R que o agente roda.
- **Excluir:** nenhuma ferramenta exclui projetos ou elementos. O agente pode remover blocos, e as versões anteriores ficam em `.rdarter/historico`, dentro do projeto.
- **Arquivos exportados:** vão só para a pasta que o app sugere. Trocar um arquivo que o RDarter não gerou exige um pedido explícito.
- **Projetos abertos sem rodar:** continuam bloqueados até você confirmar no app.
- **Desligar:** vale na hora, até para um agente que já está conectado.

## Problemas

| Mensagem ou situação | O que fazer |
|---|---|
| "Os agentes de IA estão desligados no RDarter" | Ligue a chave em **Configurações**, **Agentes de IA** |
| "Abra o RDarter uma vez neste computador" | O app ainda não criou as configurações. Abra e feche |
| "Não encontrei o R" | Em **Configurações**, **Ambiente R**, clique em **Refazer a configuração inicial** e aponte onde ele está |
| O agente não encontra o servidor | Copie o texto de novo. O caminho muda se você mudar o app de pasta |
| Os documentos saem todos parecidos | Diga no pedido o estilo, a cor, o nome de um modelo ou um elemento seu que o agente deve seguir |
| O AppImage não abre | O sistema precisa permitir o isolamento do Chromium. No Ubuntu e no Debian, use o `.deb` |

## A partir do código

```bash
npm run build
npx rdarter mcp
```

O comando espera um agente na entrada padrão e não mostra nada na tela. Em desenvolvimento, **Configurações** mostra o caminho do servidor em `dist/`.
