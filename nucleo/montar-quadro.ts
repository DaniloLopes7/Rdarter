import { camposDoHtml, mudarPropriedades } from './elemento';
import { PECAS } from './pecas';
import { inserirPeca, lerQuadro, medirPeca, mudarMarca, mudarQuadro, QUADRO_VAZIO, SEM_EXECUTAR, type Desenho } from './quadro';

/** Uma peça da tela Criar elemento, descrita em vez de arrastada. */
export interface PecaPedida {
  /** Nome que a tela mostra, como `Tabela`. */
  peca: string; x: number; y: number; largura?: number; altura?: number;
  /** Valor de exemplo de cada campo da peça, pelo nome que ele tem na lista de peças. */
  exemplo?: Readonly<Record<string, string>>;
  /** Propriedades de CSS só desta peça. */
  estilo?: Readonly<Record<string, string>>;
  /** Como `listras` e `total`, em uma tabela. */
  opcoes?: readonly string[];
}
export const OPCOES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  Tabela: { 'sem-cabecalho': 'data-sem-cabecalho', total: 'data-total', listras: 'data-listras' },
  'Código R': { 'sem-executar': SEM_EXECUTAR },
};

/** O mesmo HTML e CSS que sairia do arraste: a pessoa abre o elemento e continua com o mouse. */
export function montarQuadro({ largura, altura, fundo, cor, pecas }: { largura?: number; altura?: number; fundo?: string; cor?: string; pecas: readonly PecaPedida[] }): Desenho {
  let d = mudarQuadro(QUADRO_VAZIO, { largura, altura });
  const cores = { ...(fundo !== undefined && { background: fundo }), ...(cor !== undefined && { color: cor }) };
  if (Object.keys(cores).length) d = { ...d, css: mudarPropriedades(d.css, cores, '.quadro') };
  for (const p of pecas) {
    const modelo = PECAS.find((m) => m.nome.toLowerCase() === p.peca.toLowerCase() || m.classe === p.peca);
    if (!modelo) throw Error(`Não há peça ${p.peca}. As peças são: ${PECAS.map((m) => m.nome).join(', ')}.`);
    const { desenho, classe } = inserirPeca(d, modelo, p), larguraDaPeca = p.largura ?? modelo.largura;
    // Uma segunda peça igual ganha campos com número. A ordem deles é a mesma do modelo.
    const deAntes = camposDoHtml(modelo.html), deAgora = camposDoHtml(lerQuadro(desenho.html, desenho.css)!.pecas.at(-1)!.html), exemplo = { ...desenho.exemplo };
    for (const [campo, valor] of Object.entries(p.exemplo ?? {})) {
      const i = deAntes.indexOf(campo);
      if (i < 0) throw Error(`A peça ${modelo.nome} não tem o campo ${campo}. Ela tem: ${deAntes.join(', ') || 'nenhum'}.`);
      exemplo[deAgora[i]!] = valor;
    }
    d = { ...desenho, exemplo };
    if (larguraDaPeca && (p.largura !== undefined || p.altura !== undefined)) d = medirPeca(d, classe, { x: p.x, y: p.y, largura: larguraDaPeca, altura: p.altura ?? modelo.altura ?? null });
    if (p.estilo && Object.keys(p.estilo).length) d = { ...d, css: mudarPropriedades(d.css, { ...p.estilo }, '.' + classe) };
    for (const o of p.opcoes ?? []) {
      const marca = OPCOES[modelo.nome]?.[o];
      if (!marca) throw Error(`A peça ${modelo.nome} não tem a opção ${o}. Ela tem: ${Object.keys(OPCOES[modelo.nome] ?? {}).join(', ') || 'nenhuma'}.`);
      d = mudarMarca(d, classe, marca, true);
    }
  }
  return d;
}
