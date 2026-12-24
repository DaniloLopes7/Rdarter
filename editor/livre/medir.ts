import { dimensoes, type Medidas } from '../../nucleo/livre';
import type { Bloco, Projeto, Secao } from '../../nucleo/tipos';
import { usarBiblioteca } from '../estado/biblioteca';
import { usarDocumento } from '../estado/documento';
import { usarResultados } from '../estado/resultados';
import './livre.css';
import { PX_POR_MM as MM, corpoDoDocumento, estiloDaSombra, porNaSombra } from '../folhas/documento-em-sombra';

/**
 * Monta uma página com o HTML e o CSS do PDF fora da vista, em tamanho real, e chama `ler` com ela.
 * É síncrono: as fontes e as imagens já estão na janela, porque o mesmo conteúdo aparece nela.
 */
function noPapel<T>(projeto: Projeto, secao: Secao, larguraEmMm: number, ler: (raiz: ShadowRoot, caixa: HTMLElement) => T): T {
  const { porBloco, alterados } = usarResultados.getState(), { elementos } = usarBiblioteca.getState();
  const resultados = Object.fromEntries(secao.blocos.flatMap(b => porBloco[b.id] && !alterados[b.id] ? [[b.id, porBloco[b.id]!]] : []));
  const caixa = document.createElement('div');
  caixa.style.cssText = `position:fixed;left:-99999px;top:0;visibility:hidden;width:${larguraEmMm}mm`;
  document.body.append(caixa);
  try {
    const corpo = corpoDoDocumento({ projeto: { ...projeto, secoes: [secao] }, resultados, elementos, pasta: usarDocumento.getState().pasta });
    const raiz = porNaSombra(caixa, estiloDaSombra + corpo);
    const naJanela = [...document.images, ...[...document.querySelectorAll('[data-sombra]')].flatMap(e => [...e.shadowRoot?.querySelectorAll('img') ?? []])];
    for (const img of raiz.querySelectorAll('img')) {
      if (img.complete && img.naturalWidth) continue;
      const mesma = naJanela.find(i => i.src === img.src && i.naturalWidth);
      if (mesma) img.style.aspectRatio = `${mesma.naturalWidth} / ${mesma.naturalHeight}`;
    }
    return ler(raiz, caixa);
  } finally { caixa.remove(); }
}

/**
 * Põe a página que está na tela na largura do papel, mede e desfaz, tudo antes de o navegador desenhar.
 * Mede o que a pessoa vê, com erros do R e tudo, e por isso nada se sobrepõe ao passar para livre.
 */
function naTela(ids: readonly string[], larguraEmMm: number): Record<string, DOMRect> | null {
  const papel = document.getElementById(`conteudo-${ids[0]}`)?.closest<HTMLElement>('.rd-papel');
  // Em uma página muito longa, parte dos blocos pode não estar montada.
  if (!papel?.clientWidth || ids.some(id => !document.getElementById(`conteudo-${id}`))) return null;
  const antes = papel.style.cssText;
  papel.style.cssText = `width:${larguraEmMm}mm;max-width:none;padding:0;margin:0`;
  papel.classList.add('rd-papel--medida');
  try {
    const folha = papel.getBoundingClientRect(), caixas: Record<string, DOMRect> = {};
    for (const id of ids) {
      const r = document.getElementById(`conteudo-${id}`)?.getBoundingClientRect();
      if (r) caixas[id] = new DOMRect(r.x - folha.x, r.y - folha.y, r.width, r.height);
    }
    return caixas;
  } finally { papel.classList.remove('rd-papel--medida'); papel.style.cssText = antes; }
}

/** Lugar de cada bloco da página em fluxo, em milímetros a partir da folha, medido na largura real do papel. */
export function medirPaginaEmFluxo(projeto: Projeto, secao: string): Medidas {
  const { margemLateral, margemVertical } = projeto.pagina, blocos = projeto.secoes.find(s => s.id === secao)?.blocos ?? [];
  if (!blocos.length) return {};
  const util = dimensoes(projeto.pagina).largura - 2 * margemLateral, ids = blocos.map(b => b.id), medidas: Medidas = {};
  const caixas = naTela(ids, util) ?? noPapel(projeto, { id: secao, modo: 'fluxo', blocos }, util, (raiz, caixa) => {
    const folha = caixa.getBoundingClientRect();
    return Object.fromEntries(ids.flatMap(id => { const r = raiz.getElementById(id)?.getBoundingClientRect(); return r ? [[id, new DOMRect(r.x - folha.x, r.y - folha.y, r.width, r.height)]] : []; }));
  });
  for (const [id, r] of Object.entries(caixas)) medidas[id] = { x: margemLateral + r.x / MM, y: margemVertical + r.y / MM, largura: r.width / MM, altura: r.height / MM };
  return medidas;
}

/** Altura, em milímetros, que o conteúdo de um bloco livre ocupa em certa escala. O gráfico cede espaço, e por isso não conta. */
export function alturaNatural(bloco: Bloco, projeto: Projeto, escala = bloco.escala ?? 1): number {
  if (!bloco.moldura) return 0;
  const solto: Bloco = { ...bloco, escala, moldura: { ...bloco.moldura, x: 0, y: 0, altura: 0.1, alturaAutomatica: false } };
  return noPapel(projeto, { id: 'medida', modo: 'livre', blocos: [solto] }, dimensoes(projeto.pagina).largura, raiz => (raiz.getElementById(bloco.id)?.getBoundingClientRect().height ?? 0) / MM);
}

export const ESCALA_MINIMA = 0.5;
/** Maior escala, em passos de 1%, em que o conteúdo cabe na moldura. `null` quando nem 50% resolve. */
export function escalaQueCabe(bloco: Bloco, projeto: Projeto, medir: (escala: number) => number = k => alturaNatural(bloco, projeto, k)): number | null {
  const limite = (bloco.moldura?.altura ?? 0) + 0.2, cabe = (centesimos: number) => medir(centesimos / 100) <= limite;
  let menor = ESCALA_MINIMA * 100, maior = Math.round((bloco.escala ?? 1) * 100);
  if (!cabe(menor)) return null;
  while (menor < maior) {
    const meio = Math.ceil((menor + maior) / 2);
    if (cabe(meio)) menor = meio; else maior = meio - 1;
  }
  return menor / 100;
}
