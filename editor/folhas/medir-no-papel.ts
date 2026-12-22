import { dimensoes } from '../../nucleo/geometria';
import { corpoDoDocumento, estiloDaSombra, porNaSombra, PX_POR_MM, type Documento } from './documento-em-sombra';

export interface MedidasDoPapel {
  /** Altura natural dos blocos livres, em mm. */
  alturas: Record<string, number>;
  /** Blocos em fluxo que não partem ao meio e são mais altos que a página: o PDF parte mesmo assim. */
  altos: string[];
}

/** Monta o documento fora da vista, na largura do papel, e mede. Serve para quem abre a Prévia sem passar por Montar. */
export async function medirNoPapel(doc: Documento): Promise<MedidasDoPapel> {
  const { pagina } = doc.projeto, { largura, altura } = dimensoes(pagina), util = altura - 2 * pagina.margemVertical;
  const el = document.createElement('div'), medidas: MedidasDoPapel = { alturas: {}, altos: [] };
  el.style.cssText = `position: fixed; left: -99999px; top: 0; width: ${largura}mm; visibility: hidden; pointer-events: none`;
  el.inert = true;
  document.body.append(el);
  try {
    const raiz = porNaSombra(el, `${estiloDaSombra}<style>:host { overflow: visible } .fluxo { padding: 0 ${pagina.margemLateral}mm } .livre { width: ${largura}mm; height: ${altura}mm }</style>${corpoDoDocumento(doc)}`);
    await Promise.all([document.fonts.ready, ...[...raiz.querySelectorAll('img')].map(i => i.decode().catch(() => {}))]);
    for (const b of raiz.querySelectorAll('.moldura > .bloco')) medidas.alturas[b.id] = b.getBoundingClientRect().height / PX_POR_MM;
    for (const b of raiz.querySelectorAll('.fluxo > :is(.elemento, .imagem, .linha)'))
      if (b.getBoundingClientRect().height / PX_POR_MM > util + 0.5) medidas.altos.push(b.id || b.firstElementChild!.id);
  } finally { el.remove(); }
  return medidas;
}
