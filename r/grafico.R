# Letra e margens proporcionais ao tamanho da moldura. Com o padrão do R, um
# gráfico pequeno some entre as margens ou para com "figure margins too large".
letra_do_grafico <- function(largura, altura) max(7, min(12, round(12 * sqrt(min(largura / 5, altura / 3.4)))))
margens_do_grafico <- function() {
  margens <- c(3.2, 3.4, 2, 0.8)
  # Abaixo de uns 2 cm nem a letra 7 deixa espaço: as margens encolhem para o desenho não falhar.
  caber <- function(linhas, tamanho) min(1, 0.65 * tamanho / (linhas * graphics::par("csi")))
  vertical <- caber(5.2, graphics::par("din")[2])
  lateral <- caber(4.2, graphics::par("din")[1])
  graphics::par(mar = margens * c(vertical, lateral, vertical, lateral), mgp = c(2, 0.7, 0))
}
