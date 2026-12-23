import { trocarBloco } from '../../nucleo/secoes';
import { valoresQueServem } from '../../nucleo/item';
import type { Bloco, BlocoElemento, BlocoItem, Elemento, ElementoDeFuncao, ElementoHtml, Projeto } from '../../nucleo/tipos';
import { usarBiblioteca } from './biblioteca';
import { desfazer, mudarDocumento, usarDocumento } from './documento';
import { avisar, avisarSozinho } from './interface';

/*
 * Cada uso de um elemento guarda uma cópia, e a cópia do projeto vale mais que a biblioteca (seção 19.2, itens 4 e 5).
 * Quando as duas diferem, a pessoa decide se atualiza.
 */

/** Modelo da biblioteca com HTML ou CSS diferente da cópia do bloco, ou `null` se não há o que atualizar. */
export function modeloDiferente(bloco: BlocoElemento | BlocoItem, elementos: readonly Elemento[]): ElementoHtml | ElementoDeFuncao | null {
  const modelo = elementos.find(e => e.nome === bloco.modelo);
  if (bloco.tipo === 'item') return modelo?.tipo === 'funcao' && !modelo.conferir && modelo.r !== bloco.r ? modelo : null;
  if (modelo?.tipo !== 'html' || !bloco.copia) return null;
  return modelo.html !== bloco.copia.html || modelo.css !== bloco.copia.css ? modelo : null;
}

export const blocosDesatualizados = (p: Projeto, elementos: readonly Elemento[]): BlocoElemento[] =>
  p.secoes.flatMap(s => s.blocos).filter((b): b is BlocoElemento => b.tipo === 'elemento' && !!modeloDiferente(b, elementos));

/** Troca a cópia pela versão da biblioteca. Os valores dos campos ficam. */
export function atualizarCopias(ids: readonly string[]) {
  const { elementos } = usarBiblioteca.getState();
  const atualizar = (b: Bloco): Bloco => {
    const modelo = b.tipo === 'elemento' || b.tipo === 'item' ? modeloDiferente(b, elementos) : null;
    if (modelo?.tipo === 'funcao' && b.tipo === 'item') return { ...b, r: modelo.r, rotulo: modelo.rotulo, valores: valoresQueServem(modelo.r, b.valores) };
    return modelo?.tipo === 'html' ? { ...b, copia: { html: modelo.html, css: modelo.css, exemplo: { ...modelo.exemplo } } } as BlocoElemento : b;
  };
  const antes = usarDocumento.getState().projeto;
  mudarDocumento(p => ids.reduce((q, id) => trocarBloco(q, id, atualizar), p));
  if (usarDocumento.getState().projeto !== antes) avisar(ids.length === 1 ? 'Elemento atualizado' : 'Elementos atualizados', 'Desfazer', desfazer);
}

/** Ao abrir um projeto: diz que há cópias diferentes e oferece a troca. Não muda nada sozinho. */
export function avisarCopiasDiferentes() {
  const { projeto, sessao } = usarDocumento.getState(), { elementos } = usarBiblioteca.getState();
  const blocos = projeto ? blocosDesatualizados(projeto, elementos) : [], modelos = [...new Set(blocos.map(b => b.modelo))];
  if (!modelos.length) return;
  const rotulo = elementos.find(e => e.nome === modelos[0])?.rotulo;
  avisarSozinho(modelos.length === 1 ? `“${rotulo}” está diferente na biblioteca` : `${modelos.length} elementos estão diferentes na biblioteca`, 'Atualizar', () => atualizarCopias(blocos.map(b => b.id)), { vale: () => usarDocumento.getState().sessao === sessao });
}
