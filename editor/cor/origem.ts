import { useMemo } from 'react';
import { TEMAS, contraste, coresUsadas, textoLegivel } from '../../nucleo/cor';
import { acharBloco, aplicarEstilo } from '../../nucleo/blocos';
import { lerPropriedade, limparCss, mudarPropriedades } from '../../nucleo/elemento';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { arrastarDocumento, cancelarArraste, mudarDocumento, terminarArraste, usarDocumento } from '../estado/documento';
import { usarInterface, type SeletorAberto } from '../estado/interface';
import { arrastarRascunho, cancelarArrasteDoRascunho, mudarRascunho, terminarArrasteDoRascunho, usarRascunho, type Rascunho } from '../estado/rascunho';

export interface Escolha {
  valor: string;
  /** Troca o texto por branco ou tinta quando o fundo escolhido dificulta a leitura. */
  ajustarTexto: boolean;
}
/** De onde o seletor lê a cor e onde ele grava: a primeira regra do elemento em edição ou o estilo do bloco selecionado. */
export interface Origem {
  fundo: string; texto: string;
  titulo: string; tituloDasUsadas: string; usadas: readonly string[];
  /** Falso para forma e contorno, que não têm texto por cima. */
  comLeitura: boolean;
  mudar(e: Escolha): void;
  arrastar(e: Escolha): void;
  terminar(): void;
  cancelar(): void;
}
type Alvo = SeletorAberto['alvo'];

/** Texto que mantém a leitura sobre o fundo novo, ou `null` se o atual já serve. */
const textoAjustado = (texto: string, { valor, ajustarTexto }: Escolha) => ajustarTexto && contraste(texto, valor) < 4.5 ? textoLegivel(valor) : null;

const projetoSo = (css: string): Projeto => ({ secoes: [{ id: '', modo: 'fluxo', blocos: [{ tipo: 'elemento', id: '', modelo: '', campos: {}, copia: { html: '', css } }] }] }) as unknown as Projeto;
const coresDoCss = (css: string) => ({ fundo: lerPropriedade(css, 'background') || lerPropriedade(css, 'background-color') || '', texto: lerPropriedade(css, 'color') || '' });
export function pintarCss(css: string, alvo: Alvo, e: Escolha): string {
  if (alvo === 'texto') return mudarPropriedades(css, { color: e.valor });
  const cor = textoAjustado(coresDoCss(css).texto, e);
  return mudarPropriedades(css, { background: e.valor, 'background-color': null, ...(cor && { color: cor }) });
}

export function coresDoBloco(b: Bloco) {
  const tema = TEMAS[b.estilo?.tema ?? 'branco'];
  return { fundo: b.estilo?.fundo ?? tema.fundo, texto: b.estilo?.cor ?? tema.texto };
}
export function pintarBloco(b: Bloco, alvo: Alvo, e: Escolha): Bloco {
  if (alvo === 'texto') return aplicarEstilo(b, { cor: e.valor });
  const cor = textoAjustado(coresDoBloco(b).texto, e);
  return aplicarEstilo(b, { fundo: e.valor, ...(cor && { cor }) });
}

/** `null` quando o bloco deixou de existir. */
export function usarOrigem({ alvo, onde }: SeletorAberto): Origem | null {
  const css = usarRascunho(s => onde === 'elemento' ? s.rascunho.css : ''), projeto = usarDocumento(s => onde === 'bloco' ? s.projeto : null), id = usarInterface(s => s.selecao[0]);
  return useMemo(() => {
    const titulo = alvo === 'texto' ? 'Cor do texto' : 'Cor de fundo';
    if (onde === 'elemento') {
      const limpo = limparCss(css), f = (e: Escolha) => (r: Rascunho) => ({ css: pintarCss(r.css, alvo, e) });
      return {
        ...coresDoCss(limpo), titulo, tituloDasUsadas: 'Neste elemento', usadas: coresUsadas(projetoSo(limpo)), comLeitura: true,
        mudar: e => mudarRascunho(f(e), `cor:${alvo}`), arrastar: e => arrastarRascunho(f(e)), terminar: terminarArrasteDoRascunho, cancelar: cancelarArrasteDoRascunho,
      };
    }
    const bloco = projeto && id ? acharBloco(projeto, id)?.bloco : null;
    if (!projeto || !id || !bloco) return null;
    const f = (e: Escolha) => (p: Projeto) => trocarBloco(p, id, b => pintarBloco(b, alvo, e)), contorno = alvo === 'texto' && (bloco.tipo === 'forma' || bloco.tipo === 'imagem');
    return {
      ...coresDoBloco(bloco), titulo: contorno ? 'Cor do contorno' : bloco.tipo === 'forma' ? 'Cor da forma' : titulo,
      tituloDasUsadas: 'Neste documento', usadas: coresUsadas(projeto), comLeitura: bloco.tipo !== 'forma' && !contorno,
      mudar: e => mudarDocumento(f(e), `${id}:cor:${alvo}`), arrastar: e => arrastarDocumento(f(e)), terminar: terminarArraste, cancelar: cancelarArraste,
    };
  }, [alvo, onde, css, projeto, id]);
}
