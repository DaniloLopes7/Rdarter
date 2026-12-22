# Rscript --vanilla supervisor.R execucao.json documento.qmd corpo.md
# Roda o compilar.R em outro processo. Aplica o tempo limite de cada bloco e encerra tudo se o app morrer,
# porque aí não sobra ninguém para fazer isso.
# execucao.json: {"pai": 123, "inicio": 30, "limites": {"id-do-bloco": 10}}
args <- commandArgs(TRUE)
aqui <- normalizePath(dirname(sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))))
execucao <- jsonlite::fromJSON(args[1], simplifyVector = FALSE)

# O sistema pode dar o número de um processo morto a outro. O ps guarda também a hora em que ele começou.
app <- tryCatch(ps::ps_handle(as.integer(execucao$pai)), error = function(e) NULL)
app_vivo <- function() !is.null(app) &&
  tryCatch(ps::ps_is_running(app) && ps::ps_status(app) != "zombie", error = function(e) FALSE)
if (!app_vivo()) quit(status = 1)

agora <- function() proc.time()[["elapsed"]]
rscript <- file.path(R.home("bin"), if (.Platform$OS.type == "windows") "Rscript.exe" else "Rscript")
# stderr = "" deixa os erros irem direto para o app.
filho <- processx::process$new(rscript, c("--vanilla", file.path(aqui, "compilar.R"), args[2:3]),
                               stdout = "|", stderr = "", encoding = "UTF-8", cleanup_tree = TRUE)
bloco <- NULL
limite <- execucao$inicio
fim <- agora() + limite
conferir <- agora() + 0.5

# Só os avisos do compilar.R seguem para o app. O que system() escreve no mesmo lugar não interessa.
repassar <- function(linhas) for (l in linhas[startsWith(linhas, "{\"etapa\"")]) {
  writeLines(l, useBytes = TRUE)
  flush(stdout())
  evento <- tryCatch(jsonlite::fromJSON(l), error = function(e) NULL)
  if (!identical(evento$etapa, "bloco") || !is.character(evento$bloco)) next
  bloco <<- evento$bloco
  if (!is.null(execucao$limites[[bloco]])) limite <<- execucao$limites[[bloco]]
  fim <<- agora() + limite
}

repeat {
  filho$poll_io(as.integer(1000 * max(0, min(fim, conferir) - agora())))
  repassar(filho$read_output_lines(1000))
  if (!filho$is_alive()) {
    # O erro é a última linha, e cada leitura traz só um pedaço do que ficou no tubo. O prazo existe porque
    # um programa aberto com system("... &") pode segurar a saída, ou continuar escrevendo nela.
    prazo <- agora() + 2
    while (agora() < prazo && filho$is_incomplete_output()) {
      if (filho$poll_io(300)[["output"]] == "timeout") break
      repassar(filho$read_output_lines())
    }
    filho$kill_tree()
    break
  }
  if (agora() >= conferir) {
    if (!app_vivo()) {
      filho$kill_tree()
      quit(status = 1)
    }
    conferir <- agora() + 0.5
  }
  if (agora() >= fim) {
    filho$kill_tree()
    cat(jsonlite::toJSON(list(etapa = "knitr", bloco = bloco, mensagem = sprintf(
      if (is.null(bloco)) "O R não começou em %g segundos" else "O bloco passou de %g segundos", limite)), auto_unbox = TRUE, null = "null"), "\n", sep = "")
    quit(status = 1)
  }
}
quit(status = if (identical(filho$get_exit_status(), 0L)) 0 else 1)
