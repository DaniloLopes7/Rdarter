import { registrarAlturas } from '../estado/medidas';

const molduras = new WeakMap<Element, { id: string; largura: number }>();
let observador: ResizeObserver | undefined;

/** Um observador só para todas as molduras: as medidas de um quadro chegam juntas e viram uma mudança. */
function observar(entradas: ResizeObserverEntry[]) {
  const novas: Record<string, number> = {};
  for (const { target } of entradas) {
    const m = molduras.get(target), moldura = target.parentElement;
    if (!m || !moldura || !target.isConnected) continue;
    const { width } = moldura.getBoundingClientRect();
    // Divide pela largura da própria moldura: a escala da folha muda antes de a medida ser refeita.
    if (width) novas[m.id] = target.getBoundingClientRect().height / width * m.largura;
  }
  registrarAlturas(novas);
}
/** Mede a altura natural do conteúdo. `largura` é a da moldura, em milímetros. */
export function medirSempre(conteudo: Element, id: string, largura: number) {
  if (typeof ResizeObserver !== 'function') return;
  molduras.set(conteudo, { id, largura });
  (observador ??= new ResizeObserver(observar)).observe(conteudo);
  return () => { observador?.unobserve(conteudo); molduras.delete(conteudo); };
}
