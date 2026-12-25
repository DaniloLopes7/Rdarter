import type { Bloco, Estilo, Projeto } from '../../tipos';
import { imagemDoApp } from '../../imagens-do-app';
import { codigo, documento, em, forma, peca, tabelaDe, texto } from '../comum';

export { em, peca, tabelaDe };
export type { Bloco, Estilo };

/** As quatro cores que dão a cara do modelo. Trocar uma delas troca em todas as páginas. */
export interface Paleta { papel: string; tinta: string; destaque: string; cartao: string }
export interface ModeloNovo {
  chave: string; nome: string; descricao: string;
  grupo: 'Básicos' | 'Profissionais' | 'Artísticos';
  /** Para que serve, em poucas palavras. É por aqui que uma IA escolhe. */
  para: string;
  cores: Paleta;
  /** O que há em cada página, na ordem. */
  paginas: readonly string[];
  criar(): Projeto;
}
export function novo({ titulo, deitado, folhas, ...m }: Omit<ModeloNovo, 'criar'> & { titulo?: string; deitado?: boolean; folhas: () => Bloco[][] }): ModeloNovo {
  return {
    ...m,
    criar() {
      const p = documento(titulo ?? m.nome, 'm', ...folhas());
      p.pagina.orientacao = deitado ? 'paisagem' : 'retrato';
      p.pagina.rodape = { numero: false, titulo: false, data: false };
      for (const s of p.secoes) s.rodape = false;
      return p;
    },
  };
}

const casa = (n: number) => Math.round(n * 10) / 10;
/** O tamanho de um bloco de texto vai até 160 px. Acima disso, o título é uma peça com um campo. */
export const letrado = (fonte: string) => (v: string, x: number, y: number, w: number, tamanho: number, cor: string, e: Estilo = {}) =>
  tamanho > 160
    ? em(peca('manchete', '<div>{{titulo}}</div>', `div {font: ${e.peso ?? 400} ${tamanho}px/${e.entrelinha ?? 1.45} '${fonte}', sans-serif; letter-spacing: ${e.espacamento ?? 0}em; color: ${cor}; text-align: ${e.alinhamento ?? 'left'}; white-space: pre;}`, { titulo: v }), casa(x), casa(y), casa(w))
    : em(texto(v, { fonte, tamanho, cor, entrelinha: 1.45, ...e }), casa(x), casa(y), casa(w));
export type Letra = ReturnType<typeof letrado>;

export const caixa = (cor: string, x: number, y: number, w: number, h: number, cantos = 0): Bloco => ({ ...forma(cor, casa(x), casa(y), casa(w), casa(h)), cantos } as Bloco);
export const disco = (cor: string, x: number, y: number, d: number): Bloco => forma(cor, casa(x), casa(y), casa(d), casa(d), true);
export const fio = (cor: string, x: number, y: number, w: number, h = 0.3) => caixa(cor, x, y, w, h);
/** Contorno sem fundo. */
export const contorno = (cor: string, x: number, y: number, w: number, h: number, cantos = 0, traco = 1): Bloco => {
  const b = caixa('transparent', x, y, w, h, cantos);
  return { ...b, estilo: { ...b.estilo, borda: traco, cor } } as Bloco;
};
export const foto = (nome: string, x: number, y: number, w: number, h: number, descricao: string, cantos = 0): Bloco =>
  em({ tipo: 'imagem', id: '', arquivo: imagemDoApp(nome), descricao, enquadramento: 'preencher', cantos }, casa(x), casa(y), casa(w), casa(h));
/** Gráfico em R. Os dados vêm primeiro, um por linha, e o desenho depois da linha `# desenho`: é ali que a pessoa e a IA trocam os números. */
export const R = (r: string, x: number, y: number, w: number, h: number) => em(codigo(r, false), casa(x), casa(y), casa(w), casa(h));
/** `textos`: quantas colunas, da esquerda, são de texto. As outras são de números, alinhadas à direita. */
export const tabela = (linhas: string[][], x: number, y: number, w: number, cor: string, tamanho = 13, fonte = 'Inter', textos = 1) =>
  em({ ...tabelaDe(linhas, cor, tamanho, fonte), alinhamentos: linhas[0]!.map((_, i) => (i < textos ? 'left' : 'right')) } as Bloco, casa(x), casa(y), casa(w));

export const chip = (v: string, x: number, y: number, w: number, cor: string, fundo = '', tamanho = 11.5, fonte = 'Inter') => em(peca('etiqueta', '<span>{{texto}}</span>',
  `span {display: inline-block; font: 500 ${tamanho}px/1 '${fonte}', sans-serif; padding: .68em 1.2em .74em; border-radius: 99px; color: ${cor}; ${fundo ? `background: ${fundo}; border: 1px solid ${fundo};` : `border: 1px solid ${cor};`} white-space: nowrap;}`, { texto: v }), casa(x), casa(y), casa(w));
export const icone = (d: string, x: number, y: number, t: number, cor: string, traco = 1.5) => em(peca('icone', `<svg viewBox="0 0 24 24"><path d="${d}"></path></svg>`,
  `svg {display: block; width: 100%; height: 100%;} path {fill: none; stroke: ${cor}; stroke-width: ${traco}; stroke-linecap: round; stroke-linejoin: round;}`, {}), casa(x), casa(y), casa(t), casa(t));
export const ICONES = {
  asterisco: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', seta: 'M6.5 17.5l11-11M8.5 6.5h9v9', desce: 'M12 4v16M5.5 13.5L12 20l6.5-6.5', segue: 'M4 12h16M13.5 5.5L20 12l-6.5 6.5', mais: 'M12 4v16M4 12h16',
  pessoa: 'M12 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM5 19.5c.6-3.6 3.4-5.4 7-5.400s6.4 1.8 7 5.4', sobe: 'M4 18l5-6 4 3 7-9M15 6h5v5', lugar: 'M12 21c4-4.3 6-7.5 6-10.500a6 6 0 1 0-12 0C6 13.5 8 16.7 12 21zM12 12.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  volta: 'M19 12a7 7 0 1 1-2.3-5.200M17 3v4h-4', certo: 'M5 12.500l4.5 4.500L19 7.5', relogio: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 2', folha: 'M7 3.500h7l4 4v13H7zM14 3.500v4h4', alvo: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.500a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
} as const;
/** Título enorme e apertado, a marca destes modelos. */
export const TITULO: Estilo = { entrelinha: 1, espacamento: -0.06, peso: 500 };
/** Coluna com o topo redondo, para gráficos em R. */
export const REDONDA = `redonda <- function(x,w,h,cor){
  u <- par("usr"); p <- par("pin")
  k <- (u[4]-u[3])/p[2]/((u[2]-u[1])/p[1])
  a <- seq(0,pi,length.out=60)
  polygon(c(x+w/2*cos(a),x-w/2,x+w/2),c(h-w/2*k+w/2*k*sin(a),0,0),col=cor,border=NA)
}`;
/** Um número grande com a explicação embaixo. */
export const valor = (t: Letra) => (v: string, l: string, x: number, y: number, w: number, cor: string, tamanho = 46, fraco = cor) => [
  t(v, x, y, w, tamanho, cor, { entrelinha: 1.05, espacamento: -0.055, peso: 500 }), t(l, x, y + tamanho * 0.29 + 2, w, 12, fraco, { entrelinha: 1.4 })];
/** Barra deitada com as pontas redondas, para gráficos em R. `h` é a metade da altura. */
export const PILULA = `pilula <- function(x0,x1,y,h,cor){
  u <- par("usr"); p <- par("pin")
  r <- min(h*((u[2]-u[1])/p[1])/(abs(u[4]-u[3])/p[2]),(x1-x0)/2)
  a <- seq(-pi/2,pi/2,length.out=40)
  polygon(c(x1-r+r*cos(a),x0+r-r*cos(a)),c(y+h*sin(a),y-h*sin(a)),col=cor,border=NA)
}`;
/** A linha pequena do alto da página: quatro textos nas colunas da folha. */
export const topo = (t: Letra, [a, b, c, d]: readonly [string, string, string, string], cor: string, fraco = cor, largura = 210) => {
  const w = largura - 20, y = 10;
  return [t(a, 10, y, w * 0.34, 11.5, cor, { peso: 600 }), t(b, 10 + w * 0.39, y, w * 0.3, 11.5, fraco), t(c, 10 + w * 0.7, y, w * 0.2, 11.5, fraco), t(d, largura - 40, y, 30, 11.5, cor, { alinhamento: 'right', peso: 600 })];
};
/** Forma com os quatro cantos cortados na diagonal. */
export const recorte = (cor: string, x: number, y: number, w: number, h: number, corte = 5) => em(peca('recorte', '<div></div>',
  `div {height: 100%; background: ${cor}; clip-path: polygon(${corte}mm 0, 100% 0, 100% calc(100% - ${corte}mm), calc(100% - ${corte}mm) 100%, 0 100%, 0 ${corte}mm);}`, {}), casa(x), casa(y), casa(w), casa(h));
