import imagens from './graficos/indice.json';
import { todosOsBlocos } from '../../nucleo/blocos';
import { MODELOS } from '../../nucleo/modelos';
import type { ResultadoDeBloco } from '../../nucleo/tipos';

/** Saída dos códigos dos modelos. São fixos: guardar evita abrir o R só para mostrar a miniatura. */
export const SAIDAS_DOS_MODELOS: Readonly<Record<string, string>> = {
  'tapply(semana, factor(mes, unique(mes)), sum)': '  Janeiro Fevereiro     Março \n      276       352       572 ',
  'mean(notas)': '[1] 7',
  'median(notas)': '[1] 7.25',
  'mean(notas >= 7)': '[1] 0.6666667',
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
