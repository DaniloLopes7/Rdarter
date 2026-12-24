import { comUso, usoDoElemento } from '../../nucleo/blocos';
import { enderecoDeArquivo } from '../../nucleo/contrato';
import { escapar } from '../../nucleo/elemento';
import { familiaCss } from '../../nucleo/fontes';
import { dimensoes, temRodape } from '../../nucleo/geometria';
import { projetoParaHtml } from '../../nucleo/json-para-qmd';
import type { Bloco, Elemento, Pagina, Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { limparHtml } from '../blocos/limpar';
import estiloDoDocumento from '../../estilos/documento.css?inline';

export const PX_POR_MM = 96 / 25.4;
export const larguraEmPx = (pagina: Pagina) => dimensoes(pagina).largura * PX_POR_MM;
export const alturaEmPx = (pagina: Pagina) => dimensoes(pagina).altura * PX_POR_MM;

export interface Documento {
  projeto: Projeto; resultados: Readonly<Record<string, ResultadoDeBloco>>; elementos: readonly Elemento[];
  /** Pasta do projeto, para achar as imagens. Modelos não têm. */
  pasta: string | null;
}

// O mesmo CSS do PDF. Dentro da sombra não existe `body`: quem faz o papel dele é o hospedeiro.
const ESTILO = `${estiloDoDocumento.replace(/(^|[\s}])body(?=\s*\{)/, '$1:host')}
:host { display: block; overflow: hidden; background: #fff; }
.folha { position: relative; overflow: hidden; transform-origin: 0 0; }
.miolo { overflow: hidden; }
.pe { position: absolute; bottom: 0; display: flex; align-items: center; justify-content: space-between; font: 11pt 'Times New Roman', Tinos, serif; color: #5c626b; }`;

const limpos = new WeakMap<Bloco, Bloco>();
/** Texto e elemento de um projeto que veio de fora podem trazer HTML qualquer. */
export function limparBloco(b: Bloco): Bloco {
  const copia = usoDoElemento(b)?.copia;
  if (b.tipo !== 'texto' && !copia) return b;
  const pronto = limpos.get(b);
  if (pronto) return pronto;
  const limpo: Bloco = b.tipo === 'texto' ? { ...b, html: limparHtml(b.html) } : comUso(b, { copia: { ...copia!, html: limparHtml(copia!.html) } });
  limpos.set(b, limpo);
  return limpo;
}

const resultadosLimpos = new WeakMap<ResultadoDeBloco, ResultadoDeBloco>();
/** O HTML que um item devolveu vem do R: passa pela mesma limpeza. */
export function limparResultado(r: ResultadoDeBloco): ResultadoDeBloco {
  if (!r.partes?.some(p => p.tipo === 'html')) return r;
  const pronto = resultadosLimpos.get(r);
  if (pronto) return pronto;
  const limpo = { ...r, partes: r.partes.map(p => p.tipo === 'html' ? { ...p, html: limparHtml(p.html) } : p) };
  resultadosLimpos.set(r, limpo);
  return limpo;
}

/** HTML das páginas pedidas, pela mesma função da Prévia. Bloco sem conserto não derruba a tela: a página fica em branco. */
export function corpoDoDocumento({ projeto, resultados, elementos, pasta }: Documento, indices?: readonly number[]): string {
  const secoes = (indices ? indices.flatMap(i => projeto.secoes[i] ?? []) : projeto.secoes).map(s => ({ ...s, blocos: s.blocos.map(limparBloco) }));
  // Só os destas páginas: a miniatura mostra uma, e o documento pode ter centenas.
  const limpos = Object.fromEntries(secoes.flatMap(s => s.blocos.flatMap(b => Object.hasOwn(resultados, b.id) ? [[b.id, limparResultado(resultados[b.id]!)]] : [])));
  try {
    return projetoParaHtml({ ...projeto, secoes }, Object.fromEntries(elementos.map(e => [e.nome, e])), limpos, r => pasta ? enderecoDeArquivo(pasta, r) : r);
  } catch { return ''; }
}

/** Uma página pronta, com rodapé, reduzida por `escala`. */
export function folhaEmHtml(doc: Documento, indice: number, escala: number): string {
  const { projeto } = doc, { pagina } = projeto, secao = projeto.secoes[indice], { largura, altura } = dimensoes(pagina), { margemVertical: v, margemLateral: l } = pagina;
  if (!secao) return '';
  const livre = secao.modo === 'livre', inteira = livre && !temRodape(pagina, secao), miolo = altura - (inteira ? 0 : v);
  const esquerda = [pagina.rodape.titulo && projeto.titulo, pagina.rodape.data && new Date().toLocaleDateString('pt-BR')].filter(Boolean).join(', ');
  const direita = pagina.rodape.numero ? `Página ${indice + (pagina.primeiraPagina ?? 1)}${pagina.primeiraPagina ? '' : ` de ${projeto.secoes.length}`}` : '';
  // `transform` não refaz as quebras de linha, e a página livre precisa delas iguais às do PDF. No fluxo, `zoom` deixa a letra pequena mais nítida.
  const fundo = secao.fundo ?? pagina.fundo, topo = livre ? undefined : pagina.cabecalho, numero = indice + (pagina.primeiraPagina ?? 1);
  const reduzir = livre ? `transform: scale(${escala})` : `zoom: ${escala}`;
  return `<style>${ESTILO}</style><div class="folha" style="width: ${largura}mm; height: ${altura}mm; ${reduzir}${fundo ? `; background: ${escapar(fundo)}` : ''}">`
    + `<div class="miolo" style="height: ${miolo}mm;${livre ? '' : ` padding: ${v}mm ${l}mm 0`}">${livre ? `<style>.livre { width: ${largura}mm; height: ${miolo}mm; }</style>` : ''}${corpoDoDocumento(doc, [indice])}</div>`
    + (topo ? `<div class="pe" style="top: 0; bottom: auto; left: ${l}mm; right: ${l}mm; height: ${v}mm; font: 9pt ${escapar(familiaCss(topo.fonte ?? 'Times New Roman'))}; color: ${escapar(topo.cor ?? '#5c626b')}"><span>${escapar(topo.texto)}</span><span>${topo.numero ? numero : ''}</span></div>` : '')
    + (inteira ? '' : `<div class="pe" style="left: ${l}mm; right: ${l}mm; height: ${v}mm"><span>${escapar(esquerda)}</span><span>${escapar(direita)}</span></div>`) + '</div>';
}

export function porNaSombra(el: Element, html: string): ShadowRoot {
  const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
  // Diferente de `innerHTML`, lê as sombras declaradas dos elementos personalizados.
  raiz.setHTMLUnsafe(html);
  return raiz;
}
export const estiloDaSombra = `<style>${ESTILO}</style>`;
