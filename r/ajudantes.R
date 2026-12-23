# Funções de apoio para os itens da paleta. Quem não precisa de caixa pronta não usa nenhuma.

# Troca os sinais que o HTML leria como código.
escapar <- function(texto) {
  trocas <- c("&" = "&amp;", "<" = "&lt;", ">" = "&gt;", "\"" = "&quot;", "'" = "&#39;")
  texto <- as.character(texto)
  for (t in names(trocas)) texto <- gsub(t, trocas[[t]], texto, fixed = TRUE)
  texto
}

# HTML escrito pela pessoa, com o estilo dele.
html <- function(codigo, css = "")
  structure(list(codigo = paste(codigo, collapse = "\n"), css = paste(css, collapse = "\n")), class = "rd_html")

# As partes, uma embaixo da outra.
juntar <- function(...) structure(list(...), class = "rd_juntar")

# Uma caixa com título. O conteúdo pode ser texto, tabela, html() ou outra caixa().
caixa <- function(titulo = NULL, ..., cor = "#1f5fbf", fundo = NULL, borda = NULL) {
  misturar <- function(quanto) {
    m <- grDevices::col2rgb(cor) * quanto + 255 * (1 - quanto)
    grDevices::rgb(m[1], m[2], m[3], maxColorValue = 255)
  }
  if (is.null(fundo)) fundo <- misturar(0.08)
  if (is.null(borda)) borda <- misturar(0.35)
  css <- character()
  dentro <- vapply(list(...), function(x) {
    if (inherits(x, "rd_html")) {
      css <<- c(css, x$css)
      x$codigo
    } else if (is.data.frame(x) || is.matrix(x)) {
      linhas <- celulas_da_tabela(x)$linhas
      celula <- function(l, tag) paste0("<tr>", paste0("<", tag, ">", escapar(l), "</", tag, ">", collapse = ""), "</tr>")
      paste0("<table>", celula(linhas[[1]], "th"), paste(vapply(linhas[-1], celula, "", tag = "td"), collapse = ""), "</table>")
    } else paste0("<p>", gsub("\n", "<br>", escapar(x), fixed = TRUE), "</p>", collapse = "")
  }, "")
  html(
    paste0("<div class=\"caixa\">", if (length(titulo)) paste0("<strong>", escapar(titulo), "</strong>"), paste(dentro, collapse = ""), "</div>"),
    c(sprintf(".caixa { padding: 14px 18px; border: 1px solid %s; border-radius: 10px; background: %s; }", borda, fundo),
      sprintf(".caixa > strong { display: block; margin-bottom: 4px; color: %s; }", cor),
      ".caixa p { margin: 0; } .caixa p + p { margin-top: 6px; }",
      ".caixa table { width: 100%; border-collapse: collapse; } .caixa :is(th, td) { padding: 5px 8px 5px 0; border-bottom: 1px solid rgb(0 0 0 / .12); text-align: left; }",
      unique(css)))
}

# Células como texto. A primeira linha é o cabeçalho.
celulas_da_tabela <- function(x) {
  com_nomes <- if (is.data.frame(x)) .row_names_info(x) > 0 else !is.null(rownames(x))
  nomes <- if (com_nomes) rownames(x)
  if (inherits(x, "table")) x <- if (length(dim(x)) == 1L) as.data.frame(x, stringsAsFactors = FALSE) else as.data.frame.matrix(x)
  if (!is.data.frame(x)) {
    cabecalho <- if (is.null(colnames(x))) rep("", ncol(x)) else colnames(x)
    x <- as.data.frame(x, stringsAsFactors = FALSE)
  } else cabecalho <- names(x)
  colunas <- lapply(x, function(v) if (is.list(v)) vapply(v, toString, "") else if (is.numeric(v)) format(v, trim = TRUE) else as.character(v))
  colunas <- lapply(colunas, function(v) ifelse(is.na(v), "NA", v))
  numericas <- vapply(x, is.numeric, logical(1), USE.NAMES = FALSE)
  if (com_nomes && length(nomes) == nrow(x)) {
    colunas <- c(list(nomes), colunas)
    cabecalho <- c("", cabecalho)
    numericas <- c(FALSE, numericas)
  }
  list(linhas = c(list(cabecalho), lapply(seq_len(nrow(x)), function(i) vapply(colunas, function(v) v[[i]], "", USE.NAMES = FALSE))),
       numericas = numericas)
}

# Mostra um item em um documento do Quarto ou do R Markdown, fora do app.
mostrar_item <- function(valor, sorteio = NULL) {
  if (!is.null(sorteio)) {
    antes <- get0(".Random.seed", globalenv(), inherits = FALSE)
    on.exit(if (is.null(antes)) suppressWarnings(rm(".Random.seed", envir = globalenv())) else assign(".Random.seed", antes, envir = globalenv()))
    set.seed(sorteio)
  }
  v <- withVisible(valor)
  if (!v$visible) return(invisible())
  em_html <- function(x) {
    if (inherits(x, "rd_juntar") || (is.list(x) && is.null(attr(x, "class")))) return(paste(vapply(x, em_html, ""), collapse = "\n"))
    if (inherits(x, "rd_html"))
      return(paste0("<div><template shadowrootmode=\"open\"><style>", x$css, "</style>", x$codigo, "</template></div>"))
    if (is.data.frame(x) || is.matrix(x)) return(paste(knitr::kable(x, format = "html"), collapse = "\n"))
    if (is.atomic(x)) return(paste0("<p>", gsub("\n", "<br>", escapar(x), fixed = TRUE), "</p>", collapse = "\n"))
    print(x)
    ""
  }
  knitr::asis_output(paste0("\n\n```{=html}\n", gsub("`", "&#96;", em_html(v$value), fixed = TRUE), "\n```\n\n"))
}
