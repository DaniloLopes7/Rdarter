# Usado pelos dois caminhos: o teste no editor e o PDF.

# 75 colunas cabem na largura útil da A4 com a letra de 14 px do código.
# O knitr troca largura, aspas e janela gráfica; a sessão do editor não. Aqui os dois ficam iguais.
preparar_r <- function() {
  options(width = 75, useFancyQuotes = TRUE, device = function(...) grDevices::pdf(NULL, ...))
}

contar_linhas <- function(texto) max(1L, lengths(regmatches(texto, gregexpr("\n", texto, fixed = TRUE))))

# Texto com byte inválido não pode derrubar a conversa em JSON nem o PDF.
texto_valido <- function(x) iconv(enc2utf8(x), "UTF-8", "UTF-8", sub = "byte")

# plot() seguido de lines() registra dois desenhos, e o segundo contém o primeiro: só o último interessa.
sem_desenho_parcial <- function(res) {
  posicoes <- which(vapply(res, inherits, logical(1), "recordedplot"))
  fora <- integer()
  for (i in seq_along(posicoes)[-1]) {
    antes <- as.list(res[[posicoes[i - 1L]]][[1]])
    depois <- as.list(res[[posicoes[i]]][[1]])
    n <- length(antes)
    if (n && n <= length(depois) && identical(antes, depois[seq_len(n)]))
      fora <- c(fora, posicoes[i - 1L])
  }
  if (length(fora)) res[-fora] else res
}

# Roda o código e devolve, na ordem em que o editor mostra: saída, avisos, erros e gráficos.
# linhas: onde termina, no código, a expressão que gerou cada item de saida.
# saida: um item por linha impressa. O que o cat() deixa sem quebra se junta ao que vem depois, como no console.
executar_codigo <- function(codigo, ambiente, parar = FALSE, ...) {
  saida <- list(); linhas <- integer(); avisos <- list(); erros <- list(); graficos <- list()
  aberta <- ""
  linha <- 1L          # linha em que começa a expressão atual
  proxima <- 1L        # linha em que começa a próxima
  guardar <- function(x) {
    saida[[length(saida) + 1L]] <<- x
    linhas <<- c(linhas, max(1L, proxima - 1L))
  }
  res <- evaluate::evaluate(codigo, envir = ambiente, new_device = FALSE, stop_on_error = if (parar) 1L else 0L, ...)
  for (x in sem_desenho_parcial(res)) {
    if (inherits(x, "source")) {
      linha <- proxima
      proxima <- proxima + contar_linhas(x$src)
    } else if (inherits(x, "error")) {
      msg <- texto_valido(conditionMessage(x))
      # erro de sintaxe: a linha certa vem dentro da mensagem, como "<text>:3:0:"
      sintaxe <- regmatches(msg, regexec("^<text>:([0-9]+):[0-9]+: ", msg))[[1]]
      if (length(sintaxe)) linha <- max(1L, min(as.integer(sintaxe[2]), length(strsplit(codigo, "\n", fixed = TRUE)[[1]])))
      erros[[length(erros) + 1L]] <- list(mensagem = msg, linha = linha)
    } else if (inherits(x, "warning")) {
      avisos[[length(avisos) + 1L]] <- list(mensagem = texto_valido(conditionMessage(x)), linha = linha)
    } else if (inherits(x, "recordedplot")) {
      graficos[[length(graficos) + 1L]] <- x
    } else if (inherits(x, "message") || identical(class(x), "character")) {
      texto <- paste0(aberta, texto_valido(paste(if (is.character(x)) x else conditionMessage(x), collapse = "")))
      aberta <- if (endsWith(texto, "\n")) "" else texto
      if (aberta == "") guardar(sub("\n$", "", texto))
    } else if (!is.null(x)) {
      if (nzchar(aberta)) guardar(aberta)
      aberta <- ""
      guardar(x)   # tabela do kable e afins, que só existem no PDF
    }
  }
  if (nzchar(aberta)) guardar(aberta)
  list(saida = saida, linhas = linhas, avisos = avisos, erros = erros, graficos = graficos)
}

# O cartão pede ao R só as colunas que cabem nele. Uma largura escolhida no código da pessoa vale mais.
com_colunas <- function(colunas, codigo) {
  if (is.null(colunas)) return(codigo)
  antes <- options(width = colunas)
  on.exit(if (identical(as.numeric(getOption("width")), as.numeric(colunas))) options(antes))
  codigo
}

# Executa um bloco e devolve o que o editor precisa mostrar.
# medida: largura e altura do gráfico em polegadas, as mesmas usadas no PDF.
rodar_bloco <- function(codigo, ambiente, pasta, id, medida, colunas = NULL) {
  letra <- letra_do_grafico(medida[1], medida[2])
  abrir <- function(arquivo) grDevices::png(arquivo, width = medida[1], height = medida[2], units = "in", res = 200, pointsize = letra)
  # O bloco pode chamar setwd(). O knitr volta à pasta do projeto depois de cada chunk, e aqui também.
  raiz <- getwd()
  on.exit(setwd(raiz), add = TRUE)
  rascunho <- tempfile(fileext = ".png")
  abrir(rascunho)
  tela <- grDevices::dev.cur()
  on.exit({
    for (d in grDevices::dev.list()) grDevices::dev.off(d)
    unlink(rascunho)
  }, add = TRUE)
  grDevices::dev.control(displaylist = "enable")
  margens_do_grafico()
  r <- com_colunas(colunas, executar_codigo(codigo, ambiente))
  setwd(raiz)
  arquivos <- character()
  for (g in r$graficos) {
    arquivo <- file.path(pasta, sprintf("%s-%d.png", id, length(arquivos) + 1L))
    temporario <- tempfile(tmpdir = pasta, fileext = ".png")
    abrir(temporario)
    print(g)
    grDevices::dev.off()
    if (!file.rename(temporario, arquivo)) stop("Não foi possível salvar o gráfico.")
    arquivos <- c(arquivos, arquivo)
  }
  # as.list evita que uma lista de um item vire texto solto no JSON
  list(status = if (length(r$erros)) "erro" else "ok", saida = as.list(as.character(r$saida)), linhas = as.list(r$linhas),
       avisos = r$avisos, erros = r$erros, graficos = as.list(arquivos))
}
