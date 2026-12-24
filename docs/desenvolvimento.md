# Desenvolvimento

Como rodar o RDarter a partir do código, testar e gerar os instaladores. Para usar o app, veja o [guia de uso](guia-de-uso.md).

## O que é preciso

| Para | Precisa de |
|---|---|
| Usar o app instalado | R com `knitr`, `evaluate`, `callr` e `jsonlite` |
| Desenvolver | Node 22 ou mais novo, R com os quatro pacotes e Pandoc |

No Ubuntu:

```bash
sudo apt install r-base-core r-cran-knitr r-cran-evaluate r-cran-callr r-cran-jsonlite pandoc
npm install
```

O Ubuntu 24.04 e os mais novos impedem o Electron de `node_modules` de abrir com o isolamento de segurança (sandbox). O `npm install` não baixa mais o programa do Electron, então baixe-o antes de liberar o arquivo `chrome-sandbox`. Repita os três comandos sempre que o Electron for reinstalado ou atualizado. Não use `--no-sandbox`.

```bash
node node_modules/electron/install.js
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o app em modo de desenvolvimento |
| `npm run build` e `npm start` | Constrói e abre o app como na versão final |
| `npm test` | Testes do núcleo, do editor, do processo principal e do R |
| `npm run tipos` | Confere os tipos |
| `npm run suite` | Tudo acima, na ordem |
| `npx rdarter testar projeto.json` | Roda os blocos e escreve o resultado de cada um em JSON |
| `npx rdarter pdf projeto.json saida.pdf` | Gera o PDF sem abrir janela |
| `npx rdarter mcp` | Abre o servidor dos [agentes de IA](agentes-de-ia.md), que conversa pela entrada e pela saída padrão |

## Partes do código

| Pasta | O que tem |
|---|---|
| `nucleo/` | Regras do documento, sem tela, disco ou Electron |
| `app/` | Processo principal: arquivos, sessão do R, PDF e segurança |
| `agentes/` | Servidor MCP dos agentes de IA. Roda só com o Node: não importe o Electron aqui. O que precisa do Chromium vai por `app/trabalho.ts` |
| `editor/` | A interface, em React. Fala com o resto só por `window.rdarter` |
| `r/` | Execução dos blocos e compilação do documento |
| `cli/` | O comando `rdarter` |
| `testes/` | Testes do núcleo, do editor, do processo principal e do R |
| `ferramentas/` | Build, desenvolvimento, instaladores e miniaturas dos modelos |

## Gerar os instaladores

O instalador leva o Pandoc dentro. Baixe a versão 3.7.0.2 da [página oficial](https://github.com/jgm/pandoc/releases/tag/3.7.0.2) e ponha em:

- Linux: `recursos/pandoc/linux/pandoc` e os arquivos `COPYRIGHT` e `COPYING.rtf`
- Windows: `recursos/pandoc/windows/pandoc.exe` e os arquivos `COPYRIGHT` e `COPYING.rtf`

Os dois textos vêm no arquivo do Windows. O `COPYRIGHT` está lá com o nome `COPYRIGHT.txt`. O Pandoc que vem do `apt` não serve, porque depende de bibliotecas do sistema.

```bash
npm run instalador:linux
npm run instalador:windows
```

Os dois comandos rodam a suíte inteira antes e param se algum teste falhar ou se faltar o Pandoc. O resultado fica em `instaladores/`.

- **Linux:** no Ubuntu e no Debian, use o `.deb`. Ele configura a proteção que isola os projetos do resto do computador. O AppImage só abre em sistemas que já permitem essa proteção; nos outros, o app explica e fecha.
- **Windows:** o `.exe` pode ser gerado no Linux, sem o Wine. Ele não tem assinatura digital, então o Windows pode mostrar um aviso ao abrir.

## Licença

O RDarter usa a licença [MIT](../LICENSE): qualquer pessoa pode usar, copiar e modificar, desde que mantenha o aviso de autoria.

O instalador leva outros programas, cada um com a sua licença. O Pandoc usa a GPL, versão 2 ou posterior. Os textos vão no arquivo `LICENCAS.txt`, que o build gera.
