# Rscript --vanilla compilar.R documento.qmd corpo.md
# Fora do ambiente global, que é do código da pessoa, igual à sessão do editor.
local({
  args <- commandArgs(TRUE)
  aqui <- dirname(sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)))
  for (a in c("grafico.R", "blocos.R", "ajudantes.R", "itens.R")) source(file.path(aqui, a), local = TRUE, encoding = "UTF-8")
  atual <- NA
  terminou <- FALSE
  avisar <- function(...) {
    # system() escreve no mesmo lugar e pode deixar uma linha aberta: a quebra antes protege o JSON.
    # Um texto só: com vários, cada um é uma escrita, e um programa aberto por system() escreve no meio.
    cat(paste0("\n", jsonlite::toJSON(list(...), auto_unbox = TRUE), "\n"))
    flush(stdout())
  }
  falhar <- function(mensagem, linha = 1L) {
    terminou <<- TRUE
    avisar(etapa = "knitr", bloco = atual, mensagem = mensagem, linha = linha)
    quit(status = 1)
  }
  # quit() no código da pessoa termina com sucesso e sem o documento. Aqui vira erro do bloco.
  reg.finalizer(environment(), function(e) if (!terminou) {
    while (sink.number()) sink()
    avisar(etapa = "knitr", bloco = atual, linha = 1L,
      mensagem = "O código deste bloco encerrou o R. Tire o quit() ou o comando que fecha a sessão.")
  }, onexit = TRUE)

  # O mesmo HTML da Prévia. A crase vira entidade porque o Pandoc ainda vai ler a cerca.
  pre <- function(classe, texto) {
    trocas <- c("&" = "&#38;", "<" = "&#60;", ">" = "&#62;", "`" = "&#96;", "\t" = "&#9;")
    for (t in names(trocas)) texto <- gsub(t, trocas[[t]], texto, fixed = TRUE)
    # O HTML descarta a primeira quebra de linha de um <pre>.
    paste0("\n\n```{=html}\n<pre class=\"", classe, "\">", if (startsWith(texto, "\n")) "\n", texto, "</pre>\n```\n\n")
  }
  # Recebe o que executar_codigo() devolveu e entrega ao knitr na ordem do editor.
  agrupar <- function(codigo, r) {
    # No cartão, cada saída leva a linha do código em que nasceu: quem monta é nucleo/cartao.ts, igual à Prévia.
    cartao <- !is.null(knitr::opts_current$get("cartao"))
    if (cartao) {
      saida <- if (isFALSE(knitr::opts_current$get("echo"))) list() else list(structure(list(classe = "fonte cartao", texto = codigo), class = "rd_fonte"))
      for (i in seq_along(r$saida)) {
        x <- r$saida[[i]]
        saida[[length(saida) + 1L]] <- if (identical(class(x), "character"))
          structure(list(classe = paste0('resultado" data-linha="', r$linhas[i]), texto = x), class = "rd_pre") else x
      }
      avisos <- lapply(r$avisos, function(a) structure(list(classe = "aviso", texto = a$mensagem), class = "rd_pre"))
      return(c(saida, avisos, r$graficos))
    }
    saida <- list()
    texto <- character()
    fechar <- function() {
      if (length(texto)) saida[[length(saida) + 1L]] <<- structure(list(classe = "resultado", texto = paste(texto, collapse = "\n")), class = "rd_pre")
      texto <<- character()
    }
    for (x in r$saida) if (identical(class(x), "character")) texto <- c(texto, x) else {
      fechar()
      saida[[length(saida) + 1L]] <- x
    }
    fechar()
    avisos <- lapply(r$avisos, function(a) structure(list(classe = "aviso", texto = a$mensagem), class = "rd_pre"))
    c(list(structure(list(src = paste0(codigo, "\n")), class = "source")), saida, avisos, r$graficos)
  }
  registerS3method("sew", "rd_fonte", function(x, options, ...) pre(x$classe, x$texto), envir = asNamespace("knitr"))
  registerS3method("sew", "rd_pre", function(x, options, ...) if (options$results != "hide") pre(x$classe, x$texto), envir = asNamespace("knitr"))

  knitr::opts_knit$set(progress = FALSE, verbose = FALSE, root.dir = getwd(), width = 75)
  knitr::opts_chunk$set(comment = NA, error = FALSE, dev = "png", dpi = 300, strip.white = FALSE,
                        fig.path = paste0(dirname(args[2]), "/figuras/"))
  knitr::render_markdown()
  knitr::knit_hooks$set(
    source = function(x, options) pre("fonte", paste(x, collapse = "\n")),
    # O gancho original junta linhas em branco, inclusive dentro do código.
    chunk = function(x, options) x,
    # Sem isto o knitr escreveria "plot of chunk ..." embaixo de cada gráfico.
    plot = function(x, options) sprintf(
      '\n\n```{=html}\n<div class="grafico"><img src=".rdarter/%s/figuras/%s" alt="Gráfico gerado pelo código R"></div>\n```\n\n',
      basename(dirname(args[2])), basename(x)),
    margens = function(before, options, envir) if (before) margens_do_grafico(),
    evaluate = function(input, envir, keep_warning = TRUE, keep_message = TRUE, output_handler = NULL, ...) {
      codigo <- paste(input, collapse = "\n")
      rotulo <- knitr::opts_current$get("item")
      if (!is.null(rotulo)) {
        figuras <- file.path(dirname(args[2]), "figuras")
        dir.create(figuras, showWarnings = FALSE)
        r <- rodar_item(codigo, envir, figuras, atual, c(knitr::opts_current$get("fig.width"), knitr::opts_current$get("fig.height")))
        if (length(r$erros)) falhar(paste0(rotulo, ": ", r$erros[[1]]$mensagem), r$erros[[1]]$linha)
        # Quem monta é nucleo/item.ts, igual à Prévia.
        dados <- list(rotulo = rotulo, partes = r$partes, graficos = lapply(r$graficos, function(g) sprintf(".rdarter/%s/figuras/%s", basename(dirname(args[2])), basename(g))))
        return(list(structure(list(classe = "dados-do-item", texto = as.character(jsonlite::toJSON(dados, auto_unbox = TRUE))), class = "rd_pre")))
      }
      colunas <- knitr::opts_current$get("cartao")
      if (is.null(colunas)) colunas <- knitr::opts_current$get("colunas")
      r <- com_colunas(colunas,
        executar_codigo(codigo, envir, parar = TRUE, keep_warning = keep_warning, keep_message = keep_message, output_handler = output_handler))
      if (length(r$erros)) falhar(r$erros[[1]]$mensagem, r$erros[[1]]$linha)
      agrupar(codigo, r)
    })
  preparado <- FALSE
  knitr::opts_hooks$set(label = function(o) {
    atual <<- o$label
    # Depois que o knit() já trocou as opções dele, e uma vez só: options() da pessoa vale nos blocos seguintes.
    if (!preparado) preparar_r()
    preparado <<- TRUE
    avisar(etapa = "bloco", bloco = atual)
    o$margens <- TRUE
    o$dev.args <- list(pointsize = letra_do_grafico(o$fig.width, o$fig.height))
    o
  })
  tryCatch(knitr::knit(args[1], output = args[2], quiet = TRUE, envir = globalenv()),
    error = function(e) falhar(conditionMessage(e)))
  terminou <- TRUE
})
