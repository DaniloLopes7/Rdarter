import { linhasDaPagina, soLivre } from '../../nucleo/blocos';
import { dimensoes } from '../../nucleo/geometria';
import type { Bloco, Secao } from '../../nucleo/tipos';
import { corpoDoDocumento, estiloDaSombra, porNaSombra, PX_POR_MM, type Documento } from './documento-em-sombra';

export interface MedidasDoPapel {
  /** Altura natural dos blocos livres, em mm. */
  alturas: Record<string, number>;
  /** Blocos em fluxo que não partem ao meio e são mais altos que a página: o PDF parte mesmo assim. */
  altos: string[];
}

/** Blocos montados de uma vez. Um documento inteiro prenderia a janela por segundos. */
const POR_VEZ = 30;
const guardadas = new WeakMap<Secao, { de: readonly unknown[]; medidas: MedidasDoPapel }>();
const deQue = ({ projeto, resultados, elementos, pasta }: Documento, s: Secao) => [projeto.pagina, projeto.fontes, elementos, pasta, ...s.blocos.map(b => resultados[b.id])];

/** As medidas de uma página, se nada do que ela mostra mudou desde a última vez. */
export function medidaGuardada(doc: Documento, secao: Secao): MedidasDoPapel | null {
  const g = guardadas.get(secao), de = deQue(doc, secao);
  return g && g.de.length === de.length && g.de.every((x, i) => x === de[i]) ? g.medidas : null;
}

/** Só o que interessa medir, em partes. A altura de um bloco não depende dos outros da página. */
function partesDe(s: Secao): Bloco[][] {
  const linhas = s.modo === 'livre' ? s.blocos.filter(b => !soLivre(b.tipo)).map(b => [b])
    : linhasDaPagina(s.blocos).filter(([b]) => b!.largura === 'meia' || b!.tipo === 'elemento' || b!.tipo === 'imagem');
  return Array.from({ length: Math.ceil(linhas.length / POR_VEZ) }, (_, i) => linhas.slice(i * POR_VEZ, (i + 1) * POR_VEZ).flat());
}

/** Monta uma página fora da vista, na largura do papel, e mede. */
export async function medirPagina(doc: Documento, secao: Secao): Promise<MedidasDoPapel> {
  const pronta = medidaGuardada(doc, secao);
  if (pronta) return pronta;
  const { pagina } = doc.projeto, { largura, altura } = dimensoes(pagina), util = altura - 2 * pagina.margemVertical, medidas: MedidasDoPapel = { alturas: {}, altos: [] };
  for (const blocos of partesDe(secao)) {
    const el = document.createElement('div'), resultados = Object.fromEntries(blocos.flatMap(b => doc.resultados[b.id] ? [[b.id, doc.resultados[b.id]!]] : []));
    el.style.cssText = `position: fixed; left: -99999px; top: 0; width: ${largura}mm; visibility: hidden; pointer-events: none`;
    el.inert = true;
    document.body.append(el);
    try {
      const corpo = corpoDoDocumento({ ...doc, resultados, projeto: { ...doc.projeto, secoes: [{ ...secao, blocos }] } });
      const raiz = porNaSombra(el, `${estiloDaSombra}<style>:host { overflow: visible } .fluxo { padding: 0 ${pagina.margemLateral}mm } .livre { width: ${largura}mm; height: ${altura}mm }</style>${corpo}`);
      await Promise.all([document.fonts.ready, ...[...raiz.querySelectorAll('img')].map(i => i.decode().catch(() => {}))]);
      for (const b of raiz.querySelectorAll('.moldura > .bloco')) medidas.alturas[b.id] = b.getBoundingClientRect().height / PX_POR_MM;
      for (const b of raiz.querySelectorAll('.fluxo > :is(.elemento, .imagem, .linha)'))
        if (b.getBoundingClientRect().height / PX_POR_MM > util + 0.5) medidas.altos.push(b.id || b.firstElementChild!.id);
    } finally { el.remove(); }
    await ceder();
  }
  guardadas.set(secao, { de: deQue(doc, secao), medidas });
  return medidas;
}

/** Deixa a janela tratar cliques e teclas antes de continuar. Uma mensagem não tem a espera mínima de um temporizador. */
const ceder = () => new Promise<void>(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });

/** Mede o documento todo, uma página por vez. Serve para quem abre a Prévia sem passar por Montar. Para no meio se `vale` devolver falso. */
export async function medirNoPapel(doc: Documento, vale: () => boolean = () => true): Promise<MedidasDoPapel> {
  const tudo: MedidasDoPapel = { alturas: {}, altos: [] };
  for (const secao of doc.projeto.secoes) {
    if (!vale()) break;
    const { alturas, altos } = await medirPagina(doc, secao);
    Object.assign(tudo.alturas, alturas);
    tudo.altos.push(...altos);
  }
  return tudo;
}
