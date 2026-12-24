import type { Elemento, Projeto } from '../nucleo/tipos';
import { copiaDoElemento } from '../nucleo/elemento';
import { validarProjeto } from '../nucleo/validar';

export type Limpar = (trechos: string[], sinal?: AbortSignal) => Promise<string[]>;
const falhaNoBloco = (mensagem: string, bloco?: string) => Object.assign(Error(mensagem), { bloco });

/**
 * Único caminho do projeto até o .qmd, o PDF e a Prévia. O núcleo não limpa HTML, e o projeto pode ter vindo de outra pessoa.
 * Devolve uma cópia com o HTML limpo e com a cópia de cada elemento preenchida.
 */
export async function prepararProjeto(entrada: Projeto, elementos: () => Promise<Elemento[]>, limpar: Limpar, sinal?: AbortSignal): Promise<Projeto> {
  const validado = validarProjeto(entrada);
  if (!validado.ok) throw falhaNoBloco(validado.mensagem, validado.bloco);
  const projeto = structuredClone(validado.projeto), trechos: { html: string }[] = [];
  const blocos = projeto.secoes.flatMap(s => s.blocos);
  const biblioteca = blocos.some(b => b.tipo === 'elemento' && !b.copia) ? await elementos() : [];
  for (const b of blocos) {
    if (b.tipo === 'texto') trechos.push(b);
    if (b.tipo === 'codigo' && b.caixa) trechos.push(b.caixa.copia);
    if (b.tipo !== 'elemento') continue;
    if (!b.copia) {
      const e = biblioteca.find(x => x.nome === b.modelo);
      if (e?.tipo !== 'html') throw falhaNoBloco('Não encontrei o elemento ' + b.modelo + '.', b.id);
      b.copia = copiaDoElemento(e);
    }
    trechos.push(b.copia);
  }
  if (trechos.length) {
    const limpos = await limpar(trechos.map(t => t.html), sinal);
    if (limpos.length !== trechos.length) throw Error('Não foi possível limpar os textos.');
    trechos.forEach((t, i) => { t.html = limpos[i]!; });
  }
  return projeto;
}
