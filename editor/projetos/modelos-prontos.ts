import imagens from './graficos/indice.json';
import { todosOsBlocos } from '../../nucleo/blocos';
import { MODELOS } from '../../nucleo/modelos';
import type { ResultadoDeBloco } from '../../nucleo/tipos';

/** Saída dos códigos dos modelos. São fixos: guardar evita abrir o R só para mostrar a miniatura. */
export const SAIDAS_DOS_MODELOS: Readonly<Record<string, string>> = {
  'vendas <- c(Jan = 10, Fev = 20, Mar = 35)\nsum(vendas)': '[1] 65',
  'round(100 * diff(vendas) / head(vendas, -1))': 'Fev Mar \n100  75 ',
  'notas <- c(6, 7.5, 9, 8, 4.5, 7)\nlength(notas)': '[1] 6',
  'mean(notas)': '[1] 7',
  'median(notas)': '[1] 7.25',
  'sum(notas >= 7)\nround(100 * mean(notas >= 7))': '[1] 4\n[1] 67',
  'max(livros) - livros[["Mar"]]': '[1] 12',
  'tapply(altura, horas, mean)': ' 2  3  4  5  6 \n 7  9 11 13 15 ',
};

const arquivos: Record<string, string> = imagens;
// O Vite fornece apenas os endereços. A folha visível cria as tags img.
const urls = import.meta.glob<string>('./graficos/*.png', { eager: true, query: '?url', import: 'default' });

export const modelosProntos = MODELOS.map((m) => {
  const projeto = m.criar(),
    resultados: Record<string, ResultadoDeBloco> = {};
  for (const b of todosOsBlocos(projeto)) {
    const saida = b.tipo === 'codigo' ? SAIDAS_DOS_MODELOS[b.r] : undefined;
    const arquivo = arquivos[m.chave + '-' + b.id];
    const imagem = urls['./graficos/' + arquivo];
    if (saida || imagem)
      resultados[b.id] = {
        status: 'ok',
        saida: saida ? [saida] : [],
        avisos: [],
        erros: [],
        graficos: imagem ? [imagem] : [],
      };
  }
  return { ...m, projeto, resultados };
});
