import { usarBiblioteca } from '../estado/biblioteca';
import { usarDocumento } from '../estado/documento';
import { registrarAlturas } from '../estado/medidas';
import { semAlterados, usarResultados } from '../estado/resultados';
import { medidaGuardada, medirPagina } from './medir-no-papel';

/** Tempo sem mudanças antes de medir, e páginas medidas entre um registro e outro. */
const ESPERA = 500, POR_REGISTRO = 20;
const folga = () => new Promise<void>(ok => { if (typeof requestIdleCallback === 'function') requestIdleCallback(() => ok(), { timeout: 1000 }); else setTimeout(ok, 50); });
/** A página que está montada mede a si mesma. */
const montada = (secao: string) => !!document.querySelector(`[data-folha="${CSS.escape(secao)}"]`);

/**
 * Mede, com a janela parada, as páginas livres que ainda não foram montadas.
 * Sem isso, o aviso de bloco cortado só apareceria depois de a pessoa rolar até a página. Devolve a função que desliga.
 */
export function medirAoFundo(): () => void {
  let vez = 0, relogio: ReturnType<typeof setTimeout> | undefined;
  async function medir() {
    const minha = ++vez, { projeto, pasta } = usarDocumento.getState(), { porBloco, alterados } = usarResultados.getState(), { elementos } = usarBiblioteca.getState();
    if (!projeto) return;
    const doc = { projeto, pasta, elementos, resultados: semAlterados(porBloco, alterados) };
    let novas: Record<string, number> = {}, paginas = 0;
    const registrar = () => { registrarAlturas(novas); novas = {}; };
    for (const secao of projeto.secoes) {
      if (secao.modo !== 'livre' || montada(secao.id)) continue;
      const pronta = medidaGuardada(doc, secao);
      if (!pronta) await folga();
      if (minha !== vez) return;
      const { alturas } = pronta ?? await medirPagina(doc, secao);
      if (minha !== vez) return;
      Object.assign(novas, alturas);
      if (++paginas % POR_REGISTRO === 0) registrar();
    }
    registrar();
  }
  const agendar = () => { vez++; clearTimeout(relogio); relogio = setTimeout(() => void medir(), ESPERA); };
  const parar = [
    usarDocumento.subscribe((s, a) => { if (s.projeto !== a.projeto) agendar(); }),
    usarResultados.subscribe((s, a) => { if (s.porBloco !== a.porBloco || s.alterados !== a.alterados) agendar(); }),
    usarBiblioteca.subscribe((s, a) => { if (s.elementos !== a.elementos) agendar(); }),
  ];
  agendar();
  return () => { vez++; clearTimeout(relogio); for (const f of parar) f(); };
}
