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

export function modelo(
  chave: string,
  nome: string,
  descricao: string,
  grupo: 'Profissionais' | 'Artísticos',
  criar: () => Projeto,
) {
  return { chave, nome, descricao, grupo, criar };
}

export function edicao(titulo: string, ...paginas: Bloco[][]) {
  const p = documento(titulo, 'm', ...paginas);
  for (const s of p.secoes) if (s.modo === 'livre') s.rodape = false;
  return p;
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

export const letra = (valor: string, tamanho: number, cor: string, estilo: Estilo = {}) =>
  texto(valor, { fonte: 'Inter', entrelinha: 1.3, tamanho, cor, ...estilo });

export const linha = (
  valor: string,
  tamanho: number,
  cor: string,
  y: number,
  x = 18,
  largura = 174,
  estilo: Estilo = {},
) => em(letra(valor, tamanho, cor, estilo), x, y, largura);

export function manchete(titulo: string, tamanho: number, cor: string, y: number, x = 18, largura = 174) {
  return em(
    {
      tipo: 'elemento',
      id: '',
      modelo: 'rdarter-manchete',
      campos: { titulo },
      copia: {
        html: '<div>{{titulo}}</div>',
        css: `div {font: 700 ${tamanho}px/1.08 Inter, sans-serif; letter-spacing: -0.055em; color: ${cor}; padding: 4px 6px;}`,
      },
    },
    x,
    y,
    largura,
  );
}

export const grafico = (r: string, x: number, y: number, w: number, h: number) =>
  em(codigo(r, false), x, y, w, h);
export const tabelaDe = (linhas: string[][], cor: string, tamanho = 15): Bloco => ({
  tipo: 'tabela',
  id: '',
  linhas,
  estilo: { fonte: 'Inter', tamanho, cor },
  alinhamentos: linhas[0]!.map((_, i) => (i ? 'right' : 'left')),
});

// Coordenadas em milímetros a partir do canto superior esquerdo da folha.
export const prancha = (fundo: string, desenho: string) => [
  forma(fundo),
  grafico(
    `par(bg="${fundo}",mar=rep(0,4),xaxs="i",yaxs="i")
plot.new()
plot.window(c(0,210),c(297,0))
${desenho}`,
    0,
    0,
    210,
    297,
  ),
];

export function letreiro(titulo: string, x: number, y: number, largura: number, css: string, folga = 0) {
  return em(
    {
      tipo: 'elemento',
      id: '',
      modelo: 'rdarter-letreiro',
      campos: { titulo },
      copia: {
        html: '<div><span>{{titulo}}</span></div>',
        css: `div {padding:${folga}mm ${folga ? 4 : 0}mm;} span {display:block;${css}}`,
      },
    },
    x,
    y,
    largura,
  );
}
