import { useMemo } from 'react';
import { TEMAS, contraste, corParaHex, coresUsadas, lerCor, textoLegivel } from '../../nucleo/cor';
import { acharBloco, aplicarEstilo, soLivre } from '../../nucleo/blocos';
import { lerFuncao, valorDoAjuste } from '../../nucleo/item';
import { lerPropriedade, limparCss, mudarPropriedades } from '../../nucleo/elemento';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Projeto, ValorDeAjuste } from '../../nucleo/tipos';
import { arrastarDocumento, cancelarArraste, mudarDocumento, terminarArraste, usarDocumento } from '../estado/documento';
import { usarInterface, type SeletorAberto } from '../estado/interface';
import { seletorEmEdicao } from '../estado/quadro';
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
  /** Volta ao que era antes de a pessoa escolher uma cor. `null` quando não há o que desfazer. */
  redefinir: (() => void) | null;
}
type Alvo = SeletorAberto['alvo'];

/** Texto que mantém a leitura sobre o fundo novo, ou `null` se o atual já serve. */
const textoAjustado = (texto: string, { valor, ajustarTexto }: Escolha) => ajustarTexto && contraste(texto, valor) < 4.5 ? textoLegivel(valor) : null;

const projetoSo = (css: string): Projeto => ({ secoes: [{ id: '', modo: 'fluxo', blocos: [{ tipo: 'elemento', id: '', modelo: '', campos: {}, copia: { html: '', css } }] }] }) as unknown as Projeto;
const coresDoCss = (css: string, seletor?: string) => ({ fundo: lerPropriedade(css, 'background', seletor) || lerPropriedade(css, 'background-color', seletor) || '', texto: lerPropriedade(css, 'color', seletor) || '' });
/** Sem `seletor`, pinta a primeira regra. */
export function pintarCss(css: string, alvo: Alvo, e: Escolha, seletor?: string): string {
  if (alvo === 'texto') return mudarPropriedades(css, { color: e.valor }, seletor);
  const cor = textoAjustado(coresDoCss(css, seletor).texto || (seletor ? coresDoCss(css).texto : ''), e);
  return mudarPropriedades(css, { background: e.valor, 'background-color': null, ...(cor && { color: cor }) }, seletor);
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

/** Tira a cor própria, e o bloco volta a seguir o tema. O texto claro que combinava com o fundo antigo sai junto se ficar ilegível. */
export function semCorPropria(b: Bloco, alvo: Alvo): Bloco {
  const estilo = { ...b.estilo };
  delete estilo[alvo === 'fundo' ? 'fundo' : 'cor'];
  const novo = { ...b, estilo } as Bloco;
  if (alvo === 'fundo' && estilo.cor && contraste(estilo.cor, coresDoBloco(novo).fundo) < 4.5) delete estilo.cor;
  return novo;
}
/** Folha do documento todo, ou só de uma página. */
export const pintarFolha = (p: Projeto, secao: string | undefined, fundo: string | null): Projeto => {
  const trocar = <T extends { fundo?: string }>({ fundo: _, ...x }: T) => ({ ...x, ...(fundo && { fundo }) }) as T;
  return secao ? { ...p, secoes: p.secoes.map(s => s.id === secao ? trocar(s) : s) } : { ...p, pagina: trocar(p.pagina) };
};

/** Hexadecimal, com a transparência no fim: é o que as funções de cor do R leem. */
export const corParaR = (valor: string) => { const c = lerCor(valor); return !c ? valor : corParaHex(c) + (c.a >= 0.995 ? '' : Math.round(c.a * 255).toString(16).padStart(2, '0')); };
type Valores = Readonly<Record<string, ValorDeAjuste>>;
const semValor = (valores: Valores, nome: string) => Object.fromEntries(Object.entries(valores).filter(([k]) => k !== nome));

/** `null` quando o bloco deixou de existir. */
export function usarOrigem({ alvo, onde, secao, ajuste, doRascunho }: SeletorAberto): Origem | null {
  const rascunho = usarRascunho(s => doRascunho ? s.rascunho : null);
  const css = usarRascunho(s => onde === 'elemento' ? s.rascunho.css : ''), projeto = usarDocumento(s => onde === 'elemento' || doRascunho ? null : s.projeto), seletor = usarRascunho(s => onde === 'elemento' ? seletorEmEdicao(s) : undefined),
    // Uma peça que entrou depois volta às cores com que entrou.
    original = usarRascunho(s => onde === 'elemento' ? s.passado.find(r => !seletor || r.css.includes(seletor + ' {'))?.css ?? s.rascunho.css : ''), id = usarInterface(s => s.selecao[0]);
  return useMemo(() => {
    const titulo = alvo === 'texto' ? 'Cor do texto' : 'Cor de fundo';
    if (onde === 'elemento') {
      const limpo = limparCss(css), f = (e: Escolha) => (r: Rascunho) => ({ css: pintarCss(r.css, alvo, e, seletor) });
      return {
        ...coresDoCss(limpo, seletor), titulo, tituloDasUsadas: 'Neste elemento', usadas: coresUsadas(projetoSo(limpo)), comLeitura: true,
        mudar: e => mudarRascunho(f(e), `cor:${seletor}:${alvo}`), arrastar: e => arrastarRascunho(f(e)), terminar: terminarArrasteDoRascunho, cancelar: cancelarArrasteDoRascunho,
        redefinir: ((antes, agora) => antes[alvo] === agora[alvo] ? null : () => mudarRascunho(r => ({
          css: mudarPropriedades(r.css, alvo === 'texto' ? { color: antes.texto || null } : { background: antes.fundo || null, 'background-color': null, ...(antes.texto && { color: antes.texto }) }, seletor),
        })))(coresDoCss(limparCss(original), seletor), coresDoCss(limpo, seletor)),
      };
    }
    if (onde === 'pagina') {
      if (!projeto) return null;
      const pagina = projeto.secoes.findIndex(s => s.id === secao), propria = secao ? projeto.secoes[pagina]?.fundo : projeto.pagina.fundo;
      if (secao && pagina < 0) return null;
      const f = (e: Escolha) => (p: Projeto) => pintarFolha(p, secao, e.valor);
      return {
        fundo: propria ?? projeto.pagina.fundo ?? '#ffffff', texto: '#17181a', titulo: secao ? `Cor da página ${pagina + 1}` : 'Cor de todas as folhas', tituloDasUsadas: 'Neste documento', usadas: coresUsadas(projeto), comLeitura: false,
        mudar: e => mudarDocumento(f(e), `folha:${secao ?? ''}`), arrastar: e => arrastarDocumento(f(e)), terminar: terminarArraste, cancelar: cancelarArraste,
        redefinir: propria ? () => mudarDocumento(p => pintarFolha(p, secao, null)) : null,
      };
    }
    const bloco = projeto && id ? acharBloco(projeto, id)?.bloco : null;
    if (onde === 'ajuste') {
      const fonte = doRascunho ? rascunho : bloco?.tipo === 'item' ? bloco : null, a = fonte && lerFuncao(fonte.r)?.ajustes.find(x => x.nome === ajuste);
      if (!fonte || !ajuste || a?.tipo !== 'cor') return null;
      const { valores } = fonte, cor = String(valorDoAjuste(a, valores));
      const f = (g: (v: Valores) => Valores) => (p: Projeto) => trocarBloco(p, id!, b => b.tipo === 'item' ? { ...b, valores: g(b.valores) } : b), por = (e: Escolha) => (v: Valores) => ({ ...v, [ajuste]: corParaR(e.valor) });
      return {
        fundo: cor, texto: cor, titulo: a.rotulo, tituloDasUsadas: 'Neste documento', usadas: projeto ? coresUsadas(projeto) : [], comLeitura: false,
        ...(doRascunho
          ? { mudar: (e: Escolha) => mudarRascunho(r => ({ valores: por(e)(r.valores) }), `valor:${ajuste}`), arrastar: (e: Escolha) => arrastarRascunho(r => ({ valores: por(e)(r.valores) })), terminar: terminarArrasteDoRascunho, cancelar: cancelarArrasteDoRascunho }
          : { mudar: (e: Escolha) => mudarDocumento(f(por(e)), `${id}:valor:${ajuste}`), arrastar: (e: Escolha) => arrastarDocumento(f(por(e))), terminar: terminarArraste, cancelar: cancelarArraste }),
        redefinir: cor === a.padrao ? null : () => doRascunho ? mudarRascunho(r => ({ valores: semValor(r.valores, ajuste) })) : mudarDocumento(f(v => semValor(v, ajuste))),
      };
    }
    if (!projeto || !id || !bloco) return null;
    const f = (e: Escolha) => (p: Projeto) => trocarBloco(p, id, b => pintarBloco(b, alvo, e)), contorno = alvo === 'texto' && (bloco.tipo === 'forma' || bloco.tipo === 'imagem');
    return {
      ...coresDoBloco(bloco), titulo: contorno ? 'Cor do contorno' : bloco.tipo === 'forma' ? 'Cor da forma' : titulo,
      tituloDasUsadas: 'Neste documento', usadas: coresUsadas(projeto), comLeitura: !soLivre(bloco.tipo) && !contorno,
      mudar: e => mudarDocumento(f(e), `${id}:cor:${alvo}`), arrastar: e => arrastarDocumento(f(e)), terminar: terminarArraste, cancelar: cancelarArraste,
      redefinir: bloco.estilo?.[alvo === 'fundo' ? 'fundo' : 'cor'] === undefined ? null : () => mudarDocumento(p => trocarBloco(p, id, b => semCorPropria(b, alvo))),
    };
  }, [alvo, onde, secao, css, seletor, original, projeto, id, ajuste, doRascunho, rascunho]);
}
