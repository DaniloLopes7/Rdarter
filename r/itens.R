# Roda a função de um item da paleta. Usado pelos dois caminhos: o teste no editor e o PDF.

NADA_DO_ITEM <- "A função não desenhou nem devolveu nada. Termine com um desenho, um texto, uma tabela ou caixa()."

# Dados que o núcleo transforma em HTML. Um desenho devolvido, como o do ggplot2, vai para a tela aberta.
partes_do_valor <- function(v) {
  juntas <- function(lista) unlist(lapply(unname(lista), partes_do_valor), recursive = FALSE)
  if (is.null(v)) return(list())
  if (inherits(v, "rd_juntar") || (is.list(v) && is.null(attr(v, "class")))) return(juntas(v))
  if (inherits(v, "rd_html")) return(list(list(tipo = "html", html = texto_valido(v$codigo), css = texto_valido(v$css))))
  if (inherits(v, c("ggplot", "trellis", "recordedplot", "patchwork"))) {
    print(v)
    return(list())
  }
  if (inherits(v, c("grob", "gtable"))) {
    grid::grid.newpage()
    grid::grid.draw(v)
    return(list())
  }
  if (is.data.frame(v) || is.matrix(v) || inherits(v, "table")) {
    t <- celulas_da_tabela(v)
    return(list(list(tipo = "tabela", linhas = lapply(t$linhas, function(l) as.list(texto_valido(l))), numericas = as.list(t$numericas))))
  }
  if (is.atomic(v)) {
    if (!length(v)) return(list())
    texto <- if (is.numeric(v) && !is.object(v)) format(v, trim = TRUE) else as.character(v)
    if (!is.null(names(v))) texto <- paste0(names(v), ": ", texto)
    return(list(list(tipo = "texto", paragrafos = as.list(unname(texto_valido(texto))))))
  }
  stop("A função devolveu um objeto do tipo ", class(v)[1], ", que não vira bloco. Devolva um desenho, um texto, uma tabela ou caixa().", call. = FALSE)
}

rodar_item <- function(codigo, ambiente, pasta, id, medida) {
  # Um item não pode mudar o documento: variáveis, sorteio, opções, pasta e pacotes voltam ao que eram.
  foto <- tryCatch(as.list(ambiente, all.names = TRUE), error = function(e) NULL)
  raiz <- getwd(); opcoes <- options(); pacotes <- search(); tela_de_antes <- grDevices::dev.cur(); telas <- grDevices::dev.list(); saidas <- sink.number()
  rascunho <- tempfile("item")
  dir.create(rascunho)
  on.exit({
    while (sink.number() > saidas) sink()
    for (d in setdiff(grDevices::dev.list(), telas)) grDevices::dev.off(d)
    if (tela_de_antes %in% grDevices::dev.list()) grDevices::dev.set(tela_de_antes)
    for (p in setdiff(search(), pacotes)) try(detach(p, character.only = TRUE), silent = TRUE)
    options(opcoes)
    setwd(raiz)
    unlink(rascunho, recursive = TRUE)
    if (!is.null(foto)) {
      rm(list = setdiff(ls(ambiente, all.names = TRUE), names(foto)), envir = ambiente)
      for (n in names(foto)) if (!exists(n, envir = ambiente, inherits = FALSE) || !identical(get(n, envir = ambiente, inherits = FALSE), foto[[n]]))
        assign(n, foto[[n]], envir = ambiente)
    }
  })
  avisos <- list(); erros <- list(); partes <- list(); linha <- 1L; onde <- NULL
  guardar_erro <- function(mensagem, linha) erros <<- list(list(mensagem = texto_valido(mensagem), linha = linha))
  resultado <- function(graficos = list())
    list(status = if (length(erros)) "erro" else "ok", saida = list(), linhas = list(), avisos = avisos, erros = erros,
         graficos = if (length(erros)) list() else graficos, partes = if (length(erros)) list() else partes)

  expressoes <- tryCatch(parse(text = codigo, keep.source = TRUE, encoding = "UTF-8"), error = function(e) e)
  if (inherits(expressoes, "error")) {
    msg <- conditionMessage(expressoes)
    onde <- regmatches(msg, regexec("^<text>:([0-9]+):[0-9]+: ", msg))[[1]]
    guardar_erro(msg, if (length(onde)) as.integer(onde[2]) else 1L)
    return(resultado())
  }
  referencias <- attr(expressoes, "srcref")
  arquivo <- attr(expressoes, "srcfile")
  linhas <- vapply(referencias, function(s) as.integer(s)[1], 1L)
  e_atribuicao <- vapply(expressoes, function(e) is.call(e) && as.character(e[[1]])[1] %in% c("<-", "="), logical(1))
  # A chamada é do app, e a pessoa não a vê: um erro nela aponta para a função.
  linhas[length(linhas)] <- if (any(e_atribuicao)) linhas[max(which(e_atribuicao))] else 1L
  na_funcao <- function(chamadas) {
    for (ch in rev(chamadas)) {
      s <- attr(ch, "srcref")
      if (!is.null(s) && identical(attr(s, "srcfile"), arquivo) && as.integer(s)[1] < length(arquivo$lines)) return(as.integer(s)[1])
    }
    linha
  }

  # Ao lado das variáveis do documento, e não dentro delas.
  proprio <- new.env(parent = ambiente)
  for (n in c("caixa", "html", "escapar", "juntar", "celulas_da_tabela")) {
    f <- get(n, mode = "function")
    environment(f) <- proprio
    assign(n, f, envir = proprio)
  }
  letra <- letra_do_grafico(medida[1], medida[2])
  grDevices::svg(file.path(rascunho, "d%04d.svg"), width = medida[1], height = medida[2], pointsize = letra, bg = "transparent", onefile = FALSE)
  tela <- grDevices::dev.cur()
  grDevices::dev.control(displaylist = "enable")
  margens_do_grafico()
  # print() e cat() não entram no documento.
  sink(nullfile())
  tryCatch(withCallingHandlers({
    v <- NULL
    for (i in seq_along(expressoes)) {
      linha <- linhas[i]
      v <- withVisible(eval(expressoes[[i]], proprio))
    }
    if (v$visible) partes <- partes_do_valor(v$value)
  }, error = function(e) onde <<- na_funcao(sys.calls()),
     warning = function(w) {
       avisos[[length(avisos) + 1L]] <<- list(mensagem = texto_valido(conditionMessage(w)), linha = na_funcao(sys.calls()))
       invokeRestart("muffleWarning")
     },
     message = function(m) invokeRestart("muffleMessage")),
  error = function(e) guardar_erro(conditionMessage(e), if (is.null(onde)) linha else onde))
  while (sink.number() > saidas) sink()

  desenho <- NULL
  if (!length(erros) && tela %in% grDevices::dev.list()) {
    grDevices::dev.set(tela)
    desenho <- grDevices::recordPlot()
    # par() sozinho também fica registrado, e não desenha nada.
    feitos <- vapply(desenho[[1]], function(x) {
      funcao <- x[[2]][[1]]
      if (is.list(funcao) && is.character(funcao$name)) funcao$name else "desenho"
    }, "")
    if (all(feitos %in% c("C_par", "C_layout", "palette2"))) desenho <- NULL
  }
  for (d in setdiff(grDevices::dev.list(), telas)) grDevices::dev.off(d)
  paginas <- sort(list.files(rascunho, "^d[0-9]+[.]svg$", full.names = TRUE))
  if (is.null(desenho) || !length(paginas)) {
    if (!length(erros) && !length(partes)) guardar_erro(NADA_DO_ITEM, linha)
    return(resultado())
  }
  if (length(paginas) > 1L)
    avisos[[length(avisos) + 1L]] <- list(linha = linha, mensagem = sprintf("A função fez %d desenhos, e só o último aparece. Para juntar, use par(mfrow = c(1, %d)).", length(paginas), length(paginas)))
  pronto <- paginas[length(paginas)]
  extensao <- "svg"
  # Um vetor muito grande deixaria a página lenta. Com uma foto dentro, o SVG tem filtros que a janela e o PDF levam meio segundo para pintar.
  if (file.size(pronto) > 2e6 || any(grepl("<image", readLines(pronto, warn = FALSE), fixed = TRUE, useBytes = TRUE))) {
    pronto <- file.path(rascunho, "desenho.png")
    extensao <- "png"
    grDevices::png(pronto, width = medida[1], height = medida[2], units = "in", res = 300, pointsize = letra, bg = "transparent")
    grDevices::replayPlot(desenho)
    grDevices::dev.off()
  }
  setwd(raiz)
  destino <- file.path(pasta, sprintf("%s-1.%s", id, extensao))
  temporario <- tempfile(tmpdir = pasta, fileext = paste0(".", extensao))
  if (!file.copy(pronto, temporario) || !file.rename(temporario, destino)) stop("Não foi possível salvar o desenho.")
  resultado(list(destino))
}
