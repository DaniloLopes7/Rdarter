<p align="center">
  <img src="docs/imagens/capa.webp" alt="RDarter: monte com R, entregue em PDF. A tela do editor mostra um relatório de vendas com gráfico feito em R." width="100%">
</p>

<p align="center">
  <b>O editor visual para documentos com R.</b><br>
  Arraste os blocos, rode o código na própria página e gere o PDF.
</p>

<p align="center">
  <a href="docs/guia-de-uso.md">Guia de uso</a> &nbsp;·&nbsp;
  <a href="#instalação">Instalação</a> &nbsp;·&nbsp;
  <a href="docs/desenvolvimento.md">Desenvolvimento</a> &nbsp;·&nbsp;
  <a href="https://github.com/DaniloLopes7/Rdarter/issues">Relatar um problema</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/vers%C3%A3o-0.2_beta-d9363e?style=flat-square&labelColor=3b4048" alt="Versão 0.2 beta">
  <img src="https://img.shields.io/badge/Linux_e_Windows-3b4048?style=flat-square" alt="Linux e Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-3b4048?style=flat-square&labelColor=3b4048" alt="Licença MIT"></a>
</p>

<br>

O RDarter é um app de computador para quem analisa dados com R e precisa entregar um documento bem-feito: estudantes, professores e analistas. Texto, tabelas, imagens, gráficos e código ficam na mesma página, e você vê o resultado enquanto monta.

<br>

## Cada coisa no lugar que você quiser

Use a página **em fluxo** para relatórios e artigos: os blocos ficam um abaixo do outro, e o texto continua na folha seguinte. Use a página **livre** para capas, painéis e cartazes: você posiciona cada peça em milímetros, com guias, camadas e grupos. O mesmo documento pode ter os dois tipos.

<img src="docs/imagens/livre.webp" alt="Página livre com o título de um cartaz selecionado e o painel de posição e tamanho ao lado" width="100%">

<br>

## O R roda enquanto você escreve

Pare de digitar, e o RDarter testa o código a partir do bloco alterado. Se algo falhar, ele marca a linha e mostra a mensagem do R ali mesmo. Um bloco que demora demais é interrompido sem travar o app.

<img src="docs/imagens/codigo.webp" alt="Bloco de código R com a linha 2 marcada e a mensagem: objeto 'venda' não encontrado" width="100%">

<br>

## Confira antes de entregar

A Prévia mostra as páginas com os resultados e permite mudar papel, margens e rodapé. Na hora do PDF, o RDarter roda todo o código de novo em uma sessão limpa. Se um conteúdo não couber, ele avisa antes.

<img src="docs/imagens/previa.webp" alt="Prévia de um cartaz de três páginas, com opções de papel, margens e rodapé" width="100%">

<br>

## 18 modelos para começar

Relatório executivo, artigo científico, painel de indicadores, proposta comercial, revista, pôster e outros. Todos são editáveis, e os gráficos são feitos em R. As páginas abaixo saíram do próprio RDarter.

<img src="docs/imagens/galeria.webp" alt="Doze páginas geradas com os modelos do RDarter, entre relatórios, artigos, revistas e cartazes" width="100%">

<br>

## Feito para o trabalho do dia a dia

| Recurso | O que faz |
|:--|:--|
| **Abre o que você já tem** | Importa arquivos `.R`, `.Rmd` e `.qmd` sem alterar o original. |
| **Não prende o seu trabalho** | Salva em PDF, Word, página da web, imagens ou `.qmd`, para você continuar no RStudio ou no Quarto. |
| **Itens feitos com R** | Escreva uma função, e ela entra em Meus elementos com os próprios ajustes. |
| **Letras** | 29 fontes, e você pode importar a sua. |
| **Peças reutilizáveis** | Crie elementos com HTML e CSS e use-os em qualquer documento. |
| **Vários papéis** | A4, A5, A3, Carta e Ofício, em retrato ou paisagem. |
| **Tema claro e escuro** | Muda a interface e deixa a folha como no papel. |
| **Teclado completo** | Desfazer, duplicar, alinhar e mover com precisão de 0,1 mm. |
| **Proteção contra código desconhecido** | Pergunta antes de rodar o R de um projeto que veio de fora. |

<br>

## Instalação

| Sistema | Baixe |
|:--|:--|
| Ubuntu e Debian | [Instalador `.deb`](https://github.com/DaniloLopes7/Rdarter/releases/download/v0.2.0/RDarter-0.2.0-linux-amd64.deb) |
| Windows | [Instalador `.exe`](https://github.com/DaniloLopes7/Rdarter/releases/download/v0.2.0/RDarter-0.2.0-win-x64.exe) |
| Outras distribuições Linux | [`.AppImage`](https://github.com/DaniloLopes7/Rdarter/releases/download/v0.2.0/RDarter-0.2.0-linux-x86_64.AppImage), se o sistema permitir o isolamento de segurança do app |

> [!IMPORTANT]
> A 0.2 é uma versão beta, testada no Ubuntu e no Windows. O instalador do Windows não tem assinatura digital, então o sistema pode mostrar um aviso ao abrir. Encontrou um problema? [Conte para nós](https://github.com/DaniloLopes7/Rdarter/issues).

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
```

<br>

## Participe

Achou um problema ou tem uma ideia? [Abra uma issue](https://github.com/DaniloLopes7/Rdarter/issues) e conte o que aconteceu. Para mexer no código, comece pelo [guia de desenvolvimento](docs/desenvolvimento.md).

## Licença

O RDarter é livre, sob a [licença MIT](LICENSE). Os programas que acompanham o instalador, como o Pandoc, têm licenças próprias.
