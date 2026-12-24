import { usoDoElemento } from '../../nucleo/blocos';
import { atualizarUso, mesmaCopia, temCodigo } from '../../nucleo/elemento';
import { trocarBloco } from '../../nucleo/secoes';
import { valoresQueServem } from '../../nucleo/item';
import type { Bloco, Elemento, ElementoDeFuncao, ElementoHtml, Projeto } from '../../nucleo/tipos';
import { usarBiblioteca } from './biblioteca';
import { desfazer, mudarDocumento, usarDocumento } from './documento';
import { avisar, avisarSozinho } from './interface';

/*
 * Cada uso de um elemento guarda uma cópia, e a cópia do projeto vale mais que a biblioteca (seção 19.2, itens 4 e 5).
 * Quando as duas diferem, a pessoa decide se atualiza.
 */

/** Modelo da biblioteca com HTML, CSS ou fontes diferentes da cópia do bloco, ou `null` se não há o que atualizar. */
export function modeloDiferente(bloco: Bloco, elementos: readonly Elemento[]): ElementoHtml | ElementoDeFuncao | null {
  const uso = usoDoElemento(bloco), nome = bloco.tipo === 'item' ? bloco.modelo : uso?.modelo, modelo = elementos.find(e => e.nome === nome);
  if (bloco.tipo === 'item') return modelo?.tipo === 'funcao' && !modelo.conferir && modelo.r !== bloco.r ? modelo : null;
  if (modelo?.tipo !== 'html' || !uso?.copia || (bloco.tipo === 'codigo' && !temCodigo(modelo.html))) return null;
  return mesmaCopia(modelo, uso.copia) ? null : modelo;
}

export const blocosDesatualizados = (p: Projeto, elementos: readonly Elemento[]): Bloco[] =>
  p.secoes.flatMap(s => s.blocos).filter(b => b.tipo !== 'item' && !!modeloDiferente(b, elementos));

/** Troca a cópia pela versão da biblioteca. Os valores dos campos ficam. */
export function atualizarCopias(ids: readonly string[]) {
  const { elementos } = usarBiblioteca.getState();
  const atualizar = (b: Bloco): Bloco => {
    const modelo = modeloDiferente(b, elementos);
    if (modelo?.tipo === 'funcao' && b.tipo === 'item') return { ...b, r: modelo.r, rotulo: modelo.rotulo, valores: valoresQueServem(modelo.r, b.valores) };
    return modelo?.tipo === 'html' ? atualizarUso(b, modelo) : b;
  };
  const antes = usarDocumento.getState().projeto;
  mudarDocumento(p => ids.reduce((q, id) => trocarBloco(q, id, atualizar), p));
  if (usarDocumento.getState().projeto !== antes) avisar(ids.length === 1 ? 'Elemento atualizado' : 'Elementos atualizados', 'Desfazer', desfazer);
}

/** Ao abrir um projeto: diz que há cópias diferentes e oferece a troca. Não muda nada sozinho. */
export function avisarCopiasDiferentes() {
  const { projeto, sessao } = usarDocumento.getState(), { elementos } = usarBiblioteca.getState();
  const blocos = projeto ? blocosDesatualizados(projeto, elementos) : [], modelos = [...new Set(blocos.map(b => usoDoElemento(b)!.modelo))];
  if (!modelos.length) return;
  const rotulo = elementos.find(e => e.nome === modelos[0])?.rotulo;
  avisarSozinho(modelos.length === 1 ? `“${rotulo}” está diferente na biblioteca` : `${modelos.length} elementos estão diferentes na biblioteca`, 'Atualizar', () => atualizarCopias(blocos.map(b => b.id)), { vale: () => usarDocumento.getState().sessao === sessao });
}
