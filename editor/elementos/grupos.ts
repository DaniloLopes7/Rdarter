import { todosOsBlocos, usoDoElemento } from '../../nucleo/blocos';
import { lerFuncao } from '../../nucleo/item';
import { temCodigo } from '../../nucleo/elemento';
import type { Elemento, Projeto } from '../../nucleo/tipos';

export type Grupo = 'html' | 'funcao' | 'codigo' | 'imagem' | 'outro';
export const FILTROS = [['todos', 'Todos'], ['html', 'HTML e CSS'], ['funcao', 'Funções em R'], ['codigo', 'Código R'], ['imagem', 'Imagens']] as const;
export type Filtro = (typeof FILTROS)[number][0];

/** Uma imagem importada chega como um elemento HTML que só tem a imagem. */
const soImagem = (html: string) => /^\s*<img\b[^>]*>\s*$/i.test(html);
export function grupoDoElemento(e: Elemento): Grupo {
  if (e.tipo === 'html') return soImagem(e.html) ? 'imagem' : temCodigo(e.html) ? 'codigo' : 'html';
  if (e.tipo === 'funcao') return 'funcao';
  return e.bloco.tipo === 'codigo' || e.bloco.tipo === 'imagem' ? e.bloco.tipo : 'outro';
}

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
/** A busca não diferencia maiúsculas nem acentos. */
export const filtrar = (elementos: readonly Elemento[], filtro: Filtro, busca: string) =>
  elementos.filter(e => (filtro === 'todos' || grupoDoElemento(e) === filtro) && simples(e.rotulo).includes(simples(busca)));

export function descreverElemento(e: Elemento, emUso: boolean): string {
  const grupo = grupoDoElemento(e), campos = e.tipo === 'html' ? e.campos.length : 0, ajustes = e.tipo === 'funcao' ? lerFuncao(e.r)?.ajustes.filter(a => a.tipo !== 'medida').length ?? 0 : 0;
  const texto = e.tipo === 'funcao' ? e.conferir ? 'Importado. Confira o código' : `${ajustes} ${ajustes === 1 ? 'ajuste' : 'ajustes'}` : grupo === 'html' ? `${campos} ${campos === 1 ? 'campo' : 'campos'}` : grupo === 'codigo' ? 'Código R' : grupo === 'imagem' ? 'Imagens' : 'Bloco salvo';
  return texto + (emUso ? ', em uso' : '');
}

/** Nomes separados por vírgula: um texto igual não redesenha a biblioteca a cada mudança do documento. */
export const elementosEmUso = (p: Projeto | null) => p ? [...new Set(todosOsBlocos(p).flatMap(b => b.tipo === 'item' ? b.modelo : usoDoElemento(b)?.modelo ?? []))].join(',') : '';

/** Valores de um `barplot(c(…))` só com números. Qualquer outro código precisa do R para virar gráfico. */
export function barrasDoCodigo(r: string): number[] | null {
  const numeros = r.trim().match(/^barplot\(\s*c\(([\d.,\s]+)\)\s*\)$/)?.[1]?.split(',').map(n => n.trim());
  return numeros?.length && numeros.every(n => /^\d+(\.\d+)?$/.test(n)) ? numeros.map(Number) : null;
}
