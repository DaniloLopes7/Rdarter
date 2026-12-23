# Processo supervisor: lê um pedido JSON por linha e responde um JSON por linha.
# O código da pessoa roda em outro processo, que este encerra e abre de novo.
aqui <- normalizePath(dirname(sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))))
responder <- function(...) {
  cat(jsonlite::toJSON(list(...), auto_unbox = TRUE, null = "null"), "\n", sep = "")
  flush(stdout())
}
sem_resultado <- function(status, mensagem) list(status = status, saida = list(), avisos = list(),
  graficos = list(), erros = list(list(mensagem = mensagem, linha = 1L)))

abrir_sessao <- function() {
  # Com "|", o callr não guarda em arquivo o que system() escreve. Ele leria tudo no fim,
  # e com alguns megabytes a leitura demora mais que o limite do bloco.
  opcoes <- callr::r_session_options(env = Sys.getenv(c("LANGUAGE", "LC_ALL")), stdout = "|", stderr = "|",
                                     user_profile = FALSE, system_profile = FALSE)
  # O padrão do callr é desistir em 3 segundos. Quem cuida do prazo é o processo principal.
  s <- callr::r_session$new(options = opcoes, wait_timeout = 60000)
  s$run(function(arquivos, pasta) {
    # O que system() escreve não aparece no documento. Sem destino, encheria o tubo e pararia o bloco.
    processx::conn_set_stdout(processx::conn_create_file(nullfile(), write = TRUE))
    processx::conn_set_stderr(processx::conn_create_file(nullfile(), write = TRUE))
    setwd(pasta)
    # Fora do ambiente global, que é da pessoa: rm(list = ls()) não pode apagar isto.
    f <- new.env(parent = baseenv())
    for (a in arquivos) source(a, local = f, encoding = "UTF-8")
    f$fotos <- list()
    f$testar <- function(id, codigo, restaurar, pasta, medida, executar, colunas, item) {
      # O ambiente global é um só, como no PDF: a função criada em um bloco enxerga o que vem depois.
      if (!is.null(restaurar)) {
        # Vazio: antes do primeiro bloco não existe nada.
        foto <- if (nzchar(restaurar)) fotos[[restaurar]] else list()
        if (is.null(foto)) return(list(semFoto = TRUE))
        rm(list = ls(globalenv(), all.names = TRUE), envir = globalenv())
        list2env(foto, envir = globalenv())
      }
      r <- if (item) rodar_item(codigo, globalenv(), pasta, id, medida) else if (executar) rodar_bloco(codigo, globalenv(), pasta, id, medida, colunas) else
        list(status = "ok", saida = list(), avisos = list(), erros = list(), graficos = list())
      fotos[[id]] <<- tryCatch(as.list(globalenv(), all.names = TRUE), error = function(e) NULL)
      r
    }
    environment(f$testar) <- f
    assign(".rdarter", f, envir = attach(NULL, name = "rdarter"))
    f$preparar_r()
    NULL
  }, list(file.path(aqui, c("grafico.R", "blocos.R", "ajudantes.R", "itens.R")), getwd()))
  s
}
encerrar_sessao <- function() invisible(sessao$kill_tree())
renovar <- function() {
  responder(evento = "reabrindo")
  encerrar_sessao()
  sessao <<- abrir_sessao()
  usada <<- FALSE
  responder(evento = "pronto", r = as.character(getRversion()))
}

# Espera o resultado final. NULL quer dizer que o tempo acabou.
esperar <- function(segundos) {
  agora <- function() proc.time()[["elapsed"]]
  fim <- agora() + segundos
  repeat {
    resta <- max(0, fim - agora())
    if (sessao$poll_process(ceiling(resta * 1000)) != "timeout") {
      m <- sessao$read()
      # De 300 a 399 são mensagens no meio do caminho, que pacotes como o cli podem mandar.
      if (!is.null(m) && (m$code < 300 || m$code >= 400)) return(m)
    }
    if (resta == 0) return(NULL)
  }
}

sessao <- abrir_sessao()
usada <- FALSE
responder(evento = "pronto", r = as.character(getRversion()))
entrada <- file("stdin", "r", encoding = "UTF-8")
while (length(linha <- readLines(entrada, n = 1L, warn = FALSE)) == 1L) {
  p <- jsonlite::fromJSON(linha, simplifyVector = FALSE)
  if (identical(p$comando, "sair")) break
  restaurar <- p$aPartirDe   # NULL = documento inteiro, com a sessão limpa
  if (is.null(restaurar) && usada) renovar()
  usada <- TRUE
  perdida <- FALSE
  for (b in p$blocos) {
    # Um item que roda sozinho continua da fotografia do bloco anterior a ele.
    if (!is.null(b$depoisDe)) restaurar <- b$depoisDe
    sessao$call(function(...) as.environment("rdarter")$.rdarter$testar(...),
      list(b$id, b$r, restaurar, p$pasta, as.numeric(b$medida), !identical(b$executar, FALSE), b$colunas, isTRUE(b$item)))
    restaurar <- NULL
    r <- esperar(b$tempoLimite)
    perdida <- is.null(r) || !sessao$is_alive()
    if (perdida) encerrar_sessao()
    if (isTRUE(r$result$semFoto)) {
      responder(evento = "semFoto", pedido = p$pedido)
      break
    }
    resultado <- if (is.null(r)) sem_resultado("tempo", sprintf("O bloco passou de %g segundos", b$tempoLimite)) else
      if (perdida) sem_resultado("erro", "O código deste bloco encerrou o R. Tire o quit() ou o comando que fecha a sessão.") else
      if (!is.null(r$error)) sem_resultado("erro", conditionMessage(if (is.null(r$error$parent)) r$error else r$error$parent)) else r$result
    responder(evento = "bloco", pedido = p$pedido, id = b$id, resultado = resultado, sessaoPerdida = perdida)
    if (perdida) break
  }
  responder(evento = "fim", pedido = p$pedido)
  if (perdida) renovar()
}
encerrar_sessao()
