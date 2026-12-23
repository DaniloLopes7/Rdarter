/** Pontos de partida da tela Criar elemento, em Função em R: um para cada tipo de resultado. */
export const EXEMPLOS_DE_ITEM = [
  {
    nome: 'Desenho', icone: 'grafico',
    r: `ondas <- function(
  cor = "#1f5fbf",
  quantas = 6L,  # Quantas ondas [2 a 14]
  altura = 0.6,  # Altura das ondas [0.2 a 1]
  sorteio = 1L
) {
  x <- seq(0, 2 * pi, length.out = 300)
  par(mar = c(0, 0, 0, 0))
  plot(NULL, xlim = range(x), ylim = c(0, quantas + 1), axes = FALSE, ann = FALSE, xaxs = "i")
  for (i in seq_len(quantas)) {
    y <- i + altura * sin(x * runif(1, 1, 2.5) + runif(1, 0, 6))
    lines(x, y, col = adjustcolor(cor, 0.35 + 0.65 * i / quantas), lwd = 3)
  }
}`,
  },
  {
    nome: 'Caixa', icone: 'forma',
    r: `definicao <- function(
  titulo = "Definição",
  texto = "Média é a soma dos valores\\ndividida pela quantidade deles.",
  cor = "#1f5fbf"
) {
  caixa(titulo, texto, cor = cor)
}`,
  },
  {
    nome: 'Tabela', icone: 'tabela',
    r: `resumo <- function(
  dados,       # Dados
  casas = 1L   # Casas decimais [0 a 4]
) {
  numeros <- dados[sapply(dados, is.numeric)]
  medida <- function(f) round(sapply(numeros, f, na.rm = TRUE), casas)
  data.frame(
    Coluna = names(numeros), Média = medida(mean), Menor = medida(min), Maior = medida(max),
    row.names = NULL
  )
}`,
  },
  {
    nome: 'Texto', icone: 'texto',
    r: `comparacao <- function(
  antes = 120,
  depois = 150,
  unidade = "vendas"
) {
  mudou <- round(100 * (depois - antes) / antes)
  paste0("De ", antes, " para ", depois, " ", unidade, ": ",
         if (mudou < 0) "queda" else "alta", " de ", abs(mudou), "%.")
}`,
  },
] as const;
