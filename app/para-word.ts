import type { Projeto } from '../nucleo/tipos';
import { dimensoes } from '../nucleo/geometria';
import { objeto } from '../nucleo/validar';
import { escreverZip, lerZip } from './zip';

export interface Figura { arquivo: string; larguraMm: number; alturaMm: number }
/** `folhaMm`: altura da folha em que a figura foi impressa. */
export interface Folha extends Figura { folhaMm: number }

const VOLTA = 8;
/**
 * Dá a cada figura das páginas em fluxo (elemento, código com caixa própria, desenho ou caixa de um item) uma folha com a altura um milímetro diferente da anterior.
 * No PDF, a altura diz de quem é cada folha: um elemento longo ocupa várias, e um vazio não ocupa nenhuma.
 */
export function marcarFiguras(corpo: string, larguraMm: number, utilMm: number) {
  // Folga para a linha do parágrafo: sem ela, o Word passaria a figura para outra folha.
  const base = utilMm - 4 - VOLTA;
  let quantas = 0;
  const marcado = corpo.split(/(?=<div[^>]*\bclass="pagina )/).map((t) => /^<div[^>]*\bclass="pagina fluxo/.test(t)
    ? t.replace(/\bclass="(?:bloco elemento|bloco codigo com-caixa|figura|desenho figura)(?=[" ])/g, (c) => `${c} rd-folha-${quantas++ % VOLTA}`) : t).join('');
  const css = Array.from({ length: VOLTA }, (_, i) => `@page folha-${i} { size: ${larguraMm}mm ${base + i}mm; } .rd-folha-${i} { page: folha-${i}; }`).join('\n');
  return {
    corpo: marcado, css, quantas,
    juntar(folhas: readonly Folha[]): Figura[][] {
      const figuras: Figura[][] = Array.from({ length: quantas }, () => []);
      let i = 0;
      for (const { folhaMm, ...f } of folhas) {
        const marca = Math.round(folhaMm - base);
        while (i < quantas && i % VOLTA !== marca) i++;
        figuras[i]?.push(f);
      }
      return figuras;
    },
  };
}
type No = { t: string; c?: unknown };
const twips = (mm: number) => Math.round((mm * 1440) / 25.4);
function medidas(p: Projeto, livre: boolean) {
  const { largura, altura } = dimensoes(p.pagina), v = livre ? 0 : twips(p.pagina.margemVertical), l = livre ? 0 : twips(p.pagina.margemLateral);
  return `<w:sectPr><w:type w:val="nextPage"/><w:pgSz w:w="${twips(largura)}" w:h="${twips(altura)}"${largura > altura ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${v}" w:right="${l}" w:bottom="${v}" w:left="${l}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
}
const cm = (mm: number) => (mm / 10).toFixed(2) + 'cm';
const imagem = (f: Figura, largura: number, altura: number, descricao: string): No =>
  ({ t: 'Plain', c: [{ t: 'Image', c: [['', [], [['width', cm(largura)], ['height', cm(altura)]]], [{ t: 'Str', c: descricao }], [f.arquivo, '']] }] });
const classes = (no: No): string[] => (no.t === 'Div' && Array.isArray(no.c) ? ((no.c[0] as [string, string[]])[1] ?? []) : []);

/**
 * Troca, na árvore do Pandoc, o que o Word não sabe montar: cada página livre, cada elemento, cada código com caixa própria e cada desenho ou caixa de um item viram figura.
 * O resto continua texto, tabela e imagem comuns. `livres` e `elementos` estão na ordem do documento, e cada elemento traz uma figura por folha que ocupa.
 */
export function arvoreParaWord(arvore: unknown, p: Projeto, livres: Figura[], elementos: Figura[][]): unknown {
  if (!objeto(arvore) || !Array.isArray(arvore.blocks)) throw Error('O Pandoc não devolveu o documento.');
  const filaDeLivres = [...livres], filaDeElementos = [...elementos], util = dimensoes(p.pagina).largura - 2 * p.pagina.margemLateral;
  const trocar = (no: No): No[] => {
    const c = classes(no);
    if (c.includes('elemento') || c.includes('com-caixa') || c.includes('figura')) {
      return (filaDeElementos.shift() ?? []).map((f) => {
        const k = Math.min(1, util / f.larguraMm);
        return imagem(f, f.larguraMm * k, f.alturaMm * k, c.includes('figura') ? 'Item' : 'Elemento');
      });
    }
    if (c.includes('barra')) return [{ t: 'Para', c: [{ t: 'Strong', c: titulos(no) }] }];
    if (no.t === 'Div') return [{ ...no, c: [(no.c as unknown[])[0], ((no.c as unknown[])[1] as No[]).flatMap(trocar)] }];
    return [no];
  };
  const titulos = (no: No) => {
    const textos: No[] = [];
    const ver = (v: unknown): void => { if (Array.isArray(v)) v.forEach(ver); else if (objeto(v)) { if (v.t === 'Str' || v.t === 'Space') textos.push(v as No); else if (v.t !== 'Image') ver(v.c); } };
    ver(no.c);
    return textos;
  };
  const paginas = (arvore.blocks as No[]).filter((b) => classes(b).includes('pagina'));
  const { largura, altura } = dimensoes(p.pagina);
  const blocks = paginas.flatMap((no, i) => {
    const livre = classes(no).includes('livre'), f = livre ? filaDeLivres.shift() : undefined;
    // Três milímetros a menos: com a altura inteira, o Word passaria a figura para outra folha.
    const corpo = livre ? (f ? [imagem(f, largura, altura - 3, `Página ${i + 1}`)] : []) : trocar(no);
    return i === paginas.length - 1 ? corpo : [...corpo, { t: 'RawBlock', c: ['openxml', `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${medidas(p, livre)}</w:pPr></w:p>`] }];
  });
  return { ...arvore, blocks };
}
/** O Pandoc escreve a última seção com o papel dele. Aqui entra o do documento, e a letra vira a mesma do app. */
export function acertarWord(docx: Buffer, p: Projeto): Buffer {
  const arquivos = lerZip(docx), mudar = (nome: string, f: (t: string) => string) => { const a = arquivos.get(nome); if (a) arquivos.set(nome, Buffer.from(f(a.toString('utf8')))); };
  const ultima = medidas(p, p.secoes.at(-1)!.modo === 'livre');
  mudar('word/document.xml', (t) => {
    const fim = t.lastIndexOf('</w:body>'), antes = t.slice(0, fim).replace(/<w:sectPr(?:\s[^>]*)?(?:\/>|>(?:(?!<w:sectPr)[\s\S])*?<\/w:sectPr>)\s*$/, '');
    return antes + ultima + t.slice(fim);
  });
  mudar('word/styles.xml', (t) => t.replace(/<w:rFonts [^>]*(?:asciiTheme|hAnsiTheme)[^>]*\/>/g, '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'));
  return escreverZip(arquivos);
}
