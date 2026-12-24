import { useCallback, useEffect, useRef } from 'react';
import { CAMPO_DO_CODIGO } from '../../nucleo/dados-do-campo';
import { temCodigo } from '../../nucleo/elemento';
import { LARGURA_DO_QUADRO, medidaDoQuadro, temQuadro } from '../../nucleo/quadro';
import { AmostraDoCodigo } from '../blocos/AmostraDoCodigo';
import { ElementoIsolado } from '../blocos/ElementoIsolado';
import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { pecasDoQuadro, posicionarLivremente, usarQuadro } from '../estado/quadro';
import { registrarAtalhos } from '../atalhos';
import { cancelarGestoDoQuadro } from './gestos-do-quadro';
import { erroDeSintaxe, usarRascunho } from '../estado/rascunho';
import { PecasNaPrevia } from './PecasNaPrevia';

const LARGURAS = [{ valor: 'inteira', rotulo: 'Página inteira' }, { valor: 'meia', rotulo: 'Meia página' }] as const;

/** Mede o quadro que o navegador acabou de desenhar. */
function medir(area: HTMLElement | null, raiz: ShadowRoot | null) {
  const quadro = raiz?.querySelector<HTMLElement>('[data-quadro]'), { html, css } = usarRascunho.getState().rascunho, m = medidaDoQuadro(html, css);
  if (!area || !quadro || !m) return usarQuadro.setState({ naTela: null, confere: true });
  const a = area.getBoundingClientRect(), r = quadro.getBoundingClientRect(), e = getComputedStyle(quadro), escala = r.width / m.largura || 1;
  const n = (v: string) => (parseFloat(v) || 0) * escala, x = r.left + n(e.borderLeftWidth) + n(e.paddingLeft), y = r.top + n(e.borderTopWidth) + n(e.paddingTop);
  usarQuadro.setState({
    confere: quadro.children.length === pecasDoQuadro({ html }).length,
    naTela: {
      escala, esquerda: x - a.left, topo: y - a.top, largura: m.largura, altura: r.height / escala,
      caixas: [...quadro.children].map(p => { const c = p.getBoundingClientRect(); return { x: (c.left - x) / escala, y: (c.top - y) / escala, largura: c.width / escala, altura: c.height / escala }; }),
    },
  });
}

export function PreviaAoVivo() {
  const html = usarRascunho(s => s.rascunho.html), css = usarRascunho(s => s.rascunho.css), exemplo = usarRascunho(s => s.rascunho.exemplo), fontes = usarRascunho(s => s.rascunho.fontes), meia = usarRascunho(s => s.meiaPagina);
  const area = useRef<HTMLDivElement>(null), raiz = useRef<ShadowRoot>(null), confere = usarQuadro(s => s.confere), quebrado = !!erroDeSintaxe(css), livre = temQuadro(html);
  // Uma regra pela metade não pode apagar o estilo todo: até ela fechar, vale o último CSS inteiro.
  const inteiro = useRef('');
  if (!quebrado) inteiro.current = css;
  const aoDesenhar = useCallback((r: ShadowRoot) => { raiz.current = r; medir(area.current, r); }, []);
  useEffect(() => {
    const refazer = () => medir(area.current, raiz.current), olho = new ResizeObserver(refazer);
    if (area.current) olho.observe(area.current);
    // A letra pode chegar depois do primeiro desenho e mudar a altura das peças.
    document.fonts?.addEventListener('loadingdone', refazer);
    const soltarEsc = registrarAtalhos(e => e.key === 'Escape' && cancelarGestoDoQuadro());
    return () => { soltarEsc(); olho.disconnect(); document.fonts?.removeEventListener('loadingdone', refazer); usarQuadro.setState({ naTela: null, gesto: null, trazendo: null }); };
  }, []);
  return (
    <section aria-label="Prévia" className="rd-cartao rd-previa-viva">
      <div className="rd-previa-viva__topo">
        <h2>Prévia</h2>
        {!livre && html.trim() && !quebrado && <Botao onClick={() => { const r = area.current?.getBoundingClientRect(); posicionarLivremente(r ? r.height / r.width * LARGURA_DO_QUADRO : 200); }}>Posicionar livremente</Botao>}
        <Alternador rotulo="Largura da prévia" valor={meia ? 'meia' : 'inteira'} opcoes={LARGURAS} aoMudar={v => usarRascunho.setState({ meiaPagina: v === 'meia' })} />
      </div>
      <div className={livre ? 'rd-previa-viva__fundo rd-previa-viva__fundo--quadro rd-pontilhado' : 'rd-previa-viva__fundo rd-pontilhado'}>
        <div ref={area} data-area-do-quadro="" className={meia ? 'rd-previa-viva__area rd-previa-viva__meia' : 'rd-previa-viva__area'}>
          <ElementoIsolado html={html} css={inteiro.current} exemplo={exemplo} fontes={fontes} aoDesenhar={aoDesenhar}>{temCodigo(html) ? <AmostraDoCodigo codigo={exemplo[CAMPO_DO_CODIGO] ?? ''} /> : undefined}</ElementoIsolado>
          {livre && confere && !quebrado && <PecasNaPrevia />}
        </div>
      </div>
      {livre && (quebrado || !confere) && <p role="status" className="rd-previa-viva__nota">{quebrado ? 'Corrija o CSS para voltar a arrastar as peças.' : 'O HTML tem uma etiqueta sem fechar. Corrija para voltar a arrastar as peças.'}</p>}
    </section>
  );
}
