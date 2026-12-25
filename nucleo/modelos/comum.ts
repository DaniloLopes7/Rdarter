import type { Bloco, Estilo, Moldura, Projeto, Secao } from '../tipos';
import { PAGINA_PADRAO } from '../blocos';
import { escapar } from '../elemento';
export const texto = (t: string, estilo?: Estilo): Bloco => ({
  tipo: 'texto',
  id: '',
  html: '<p>' + escapar(t).replaceAll('\n', '<br>') + '</p>',
  estilo,
});
export const codigo = (r: string, mostrarCodigo = true): Bloco => ({
  tipo: 'codigo',
  id: '',
  r,
  mostrarCodigo,
  tempoLimite: 10,
});
export const meia = (b: Bloco): Bloco => ({ ...b, largura: 'meia' });
export function em(b: Bloco, x: number, y: number, largura: number, altura?: number): Bloco {
  const moldura: Moldura = { x, y, largura, altura: altura ?? 12, alturaAutomatica: altura === undefined };
  return { ...b, moldura };
}
export function documento(titulo: string, prefixo: string, ...listas: Bloco[][]): Projeto {
  let n = 0;
  const secoes: Secao[] = listas.map((lista, i) => {
    const livre = !!lista[0]?.moldura;
    const id = i || livre ? prefixo + ++n : 'q0';
    return {
      id,
      modo: livre ? 'livre' : 'fluxo',
      blocos: lista.map((b, j) => ({ ...b, id: prefixo + ++n, ...(livre ? { camada: j + 1 } : {}) })),
    };
  });
  return { formato: 'rdarter/projeto', versao: 2, titulo, pagina: structuredClone(PAGINA_PADRAO), secoes };
}

export function forma(fundo: string, x = 0, y = 0, largura = 210, altura = 297, oval = false) {
  return em(
    {
      tipo: 'forma',
      id: '',
      forma: oval ? 'oval' : 'retangulo',
      cantos: 0,
      travado: true,
      estilo: { fundo },
    },
    x,
    y,
    largura,
    altura,
  );
}

export const tabelaDe = (linhas: string[][], cor: string, tamanho = 15, fonte = 'Hanken Grotesk'): Bloco => ({
  tipo: 'tabela',
  id: '',
  linhas,
  estilo: { fonte, tamanho, cor },
  alinhamentos: linhas[0]!.map((_, i) => (i ? 'right' : 'left')),
});

/** Peça feita com HTML e CSS próprios, com os textos em campos que a pessoa troca no painel. */
export const peca = (nome: string, html: string, css: string, campos: Record<string, string>): Bloco => ({
  tipo: 'elemento', id: '', modelo: 'rdarter-' + nome, campos, copia: { html, css },
});
