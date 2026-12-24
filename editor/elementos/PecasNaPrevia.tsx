import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import type { Caixa } from '../../nucleo/geometria';
import { modeloDaPeca } from '../../nucleo/pecas';
import type { PecaDoQuadro } from '../../nucleo/quadro';
import { classes } from '../comum/classes';
import { chaveDaPeca, deslocarPecas, duplicarSelecao, excluirPecas, paraCamadaDoQuadro, pecasDoQuadro, selecionarPecas, usarQuadro } from '../estado/quadro';
import { usarRascunho } from '../estado/rascunho';
import { apertarPeca, cancelarGestoDoQuadro, lacarPecas, puxarAlcaDaPeca, puxarBase, type AlcaDoQuadro } from './gestos-do-quadro';

const ALCAS: (AlcaDoQuadro & { cursor: string; classe: string })[] = [
  { x: -1, y: -1, cursor: 'nwse-resize', classe: 'canto' }, { x: 1, y: -1, cursor: 'nesw-resize', classe: 'canto' }, { x: 1, y: 1, cursor: 'nwse-resize', classe: 'canto' }, { x: -1, y: 1, cursor: 'nesw-resize', classe: 'canto' },
  { x: 0, y: -1, cursor: 'ns-resize', classe: 'topo' }, { x: 1, y: 0, cursor: 'ew-resize', classe: 'direita' }, { x: 0, y: 1, cursor: 'ns-resize', classe: 'base' }, { x: -1, y: 0, cursor: 'ew-resize', classe: 'esquerda' },
];
const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Leva o cursor ao conteúdo da peça, no painel. */
const irParaConteudo = () => { const campo = document.getElementById('conteudo-da-peca') as HTMLInputElement | null; campo?.focus(); campo?.select?.(); };
export const nomeDaPeca = (p: PecaDoQuadro) => modeloDaPeca(p.classe)?.nome ?? 'Peça';

/**
 * Camada por cima do elemento desenhado: cada peça tem um botão transparente do tamanho dela.
 * Assim o mouse, o teclado e o leitor de tela chegam às peças sem tocar no HTML da pessoa.
 */
export function PecasNaPrevia() {
  // Com o mouse, quem decide a seleção é o clique: Shift soma, e o foco sozinho trocaria.
  const apertando = useRef(false), html = usarRascunho(s => s.rascunho.html), selecao = usarRascunho(s => s.pecas), naTela = usarQuadro(s => s.naTela), gesto = usarQuadro(s => s.gesto);
  if (!naTela) return null;
  const pecas = pecasDoQuadro({ html }), { escala, esquerda, topo } = naTela;
  const lugar = (c: Caixa): CSSProperties => ({ left: esquerda + c.x * escala, top: topo + c.y * escala, width: c.largura * escala, height: c.altura * escala });
  const escolhidas = pecas.filter(p => selecao.includes(chaveDaPeca(p)) && naTela.caixas[p.indice]), so = escolhidas.length === 1 ? escolhidas[0]! : null, caixa = so && naTela.caixas[so.indice]!;
  const pequena = caixa && Math.min(caixa.largura, caixa.altura) * escala < 34;
  // Em uma peça fina, a alça do meio cobriria a peça vizinha.
  const baixa = caixa && caixa.altura * escala < 24, estreita = caixa && !baixa && caixa.largura * escala < 24;
  const tecla = (e: KeyboardEvent) => {
    const seta = SETAS[e.key], ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'a') selecionarPecas(pecas.map(chaveDaPeca));
    else if (e.key === 'Escape') { if (!cancelarGestoDoQuadro()) { if (!escolhidas.length) return; selecionarPecas([]); } }
    else if (!escolhidas.length) return;
    else if (seta && !ctrl && !e.altKey) deslocarPecas(seta[0] * (e.shiftKey ? 10 : 1), seta[1] * (e.shiftKey ? 10 : 1));
    else if (e.key === 'Delete' || e.key === 'Backspace') excluirPecas();
    else if (ctrl && e.key.toLowerCase() === 'd') duplicarSelecao();
    else if (!ctrl && (e.key === ']' || e.key === '[')) paraCamadaDoQuadro(e.key === ']' ? 'frente' : 'tras');
    else if (e.key === 'Enter') irParaConteudo();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    <div className={classes('rd-pecas', gesto && 'rd-pecas--em-gesto')} role="group" aria-label="Peças do elemento" onKeyDown={tecla} onPointerDown={e => { if (e.target === e.currentTarget) { e.preventDefault(); lacarPecas(e, e.currentTarget.getBoundingClientRect()); } }}>
      {pecas.map(p => {
        const c = naTela.caixas[p.indice], chave = chaveDaPeca(p);
        return c && <button key={p.indice} type="button" data-peca={chave} aria-pressed={selecao.includes(chave)} aria-label={nomeDaPeca(p)} title={`${nomeDaPeca(p)}. Arraste para mover`} className="rd-peca" style={lugar(c)}
          onPointerDown={e => { apertando.current = true; e.currentTarget.focus({ preventScroll: true }); apertando.current = false; apertarPeca(e, chave); }} onDoubleClick={irParaConteudo}
          onFocus={() => { if (!apertando.current && !selecao.includes(chave)) selecionarPecas([chave]); }} />;
      })}
      {escolhidas.map(p => <div key={p.indice} className={classes('rd-selecao', !so && 'rd-selecao--fina')} style={lugar(naTela.caixas[p.indice]!)} />)}
      {caixa && gesto?.tipo !== 'mover' && gesto?.tipo !== 'laco' && ALCAS.filter(a => (!pequena || !a.x !== !a.y) && !(baixa && a.y) && !(estreita && a.x)).map(({ cursor, classe, ...alca }) => (
        <span key={`${alca.x}${alca.y}`} className={`rd-alca rd-alca--${classe}`} data-alca={`${alca.x},${alca.y}`} style={{ left: esquerda + (caixa.x + caixa.largura * (alca.x + 1) / 2) * escala, top: topo + (caixa.y + caixa.altura * (alca.y + 1) / 2) * escala, cursor }} onPointerDown={e => { e.preventDefault(); puxarAlcaDaPeca(e, chaveDaPeca(so!), alca); }} />
      ))}
      {!gesto && <span className="rd-pecas__base" title="Arraste para mudar a altura do quadro" style={{ left: esquerda, top: topo + naTela.altura * escala, width: naTela.largura * escala }} onPointerDown={e => { e.preventDefault(); puxarBase(e); }} />}
      {gesto?.guias?.map((g, i) => <div key={i} className="rd-guia" style={g.eixo === 'x' ? { left: esquerda + g.em * escala, top: topo + g.de * escala, width: 1, height: (g.ate - g.de) * escala } : { top: topo + g.em * escala, left: esquerda + g.de * escala, height: 1, width: (g.ate - g.de) * escala }} />)}
      {gesto?.tipo === 'laco' && <div className="rd-laco-de-pecas" style={lugar(gesto.caixa)} />}
      {gesto?.texto && <div role="status" className="rd-medida rd-pecas__medida" style={{ left: esquerda + (gesto.caixa.x + gesto.caixa.largura / 2) * escala, top: topo + (gesto.caixa.y + gesto.caixa.altura) * escala }}>{gesto.texto}</div>}
    </div>
  );
}
