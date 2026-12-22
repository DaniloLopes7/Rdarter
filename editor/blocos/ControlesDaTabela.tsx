import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { BlocoTabela } from '../../nucleo/tipos';
import { registrarAtalhos } from '../atalhos';
import { Icone } from '../comum/Icone';
import { Menu, type GrupoDeMenu } from '../comum/Menu';
import { Reticencias } from '../comum/Reticencias';
import { alinharColuna, excluirColuna, excluirLinha, inserirColuna, inserirLinha, moverColuna, moverLinha, totalDeColunas } from './tabela';

interface Props {
  bloco: BlocoTabela;
  caixa: RefObject<HTMLDivElement | null>;
  celula: { i: number; j: number } | null;
  aoMudar: (f: (b: BlocoTabela) => BlocoTabela) => void;
  /** Leva o cursor para a célula, depois da mudança. */
  aoIr: (i: number, j: number) => void;
}

/** Botões da linha e da coluna da célula em uso, e os de acrescentar no fim. */
export function ControlesDaTabela({ bloco, caixa, celula, aoMudar, aoIr }: Props) {
  const [aberto, setAberto] = useState<{ tipo: 'linha' | 'coluna'; i: number; j: number } | null>(null), menu = useRef<HTMLDivElement>(null);
  const [lugar, setLugar] = useState<{ x: number; y: number } | null>(null);
  const linhas = bloco.linhas.length, colunas = totalDeColunas(bloco.linhas), alvo = aberto ?? celula, i = alvo?.i, j = alvo?.j;
  // Medida em px da própria caixa: na página livre ela está dentro de uma escala.
  useLayoutEffect(() => {
    const celulaNoDom = i === undefined ? null : caixa.current?.querySelector<HTMLElement>(`[data-celula="${i}-${j}"]`)?.parentElement, linha = celulaNoDom?.parentElement;
    const novo = celulaNoDom && linha ? { x: celulaNoDom.offsetLeft + celulaNoDom.offsetWidth / 2, y: linha.offsetTop + linha.offsetHeight / 2 } : null;
    setLugar(l => l?.x === novo?.x && l?.y === novo?.y ? l : novo);
  }, [bloco, i, j, caixa]);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node)) setAberto(null); };
    document.addEventListener('pointerdown', fora, true);
    menu.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const parar = registrarAtalhos(e => { if (e.key !== 'Escape') return false; setAberto(null); return true; });
    return () => { document.removeEventListener('pointerdown', fora, true); parar(); };
  }, [aberto]);
  const fazer = (f: (b: BlocoTabela) => BlocoTabela, vaiI: number, vaiJ: number) => () => { aoMudar(f); aoIr(vaiI, vaiJ); };
  const acoes = (tipo: 'linha' | 'coluna', y: number, x: number): GrupoDeMenu[] => tipo === 'linha' ? [
    [{ texto: 'Inserir linha antes', icone: 'subir', aoEscolher: fazer(b => inserirLinha(b, y), y, x) }, { texto: 'Inserir linha depois', icone: 'descer', aoEscolher: fazer(b => inserirLinha(b, y + 1), y + 1, x) }],
    [y > 0 && { texto: 'Mover para cima', icone: 'subir', aoEscolher: fazer(b => moverLinha(b, y, y - 1), y - 1, x) }, y < linhas - 1 && { texto: 'Mover para baixo', icone: 'descer', aoEscolher: fazer(b => moverLinha(b, y, y + 1), y + 1, x) }],
    [linhas > 1 && { texto: 'Excluir linha', icone: 'excluir', apaga: true, aoEscolher: fazer(b => excluirLinha(b, y), Math.min(y, linhas - 2), x) }],
  ] : [
    [{ texto: 'Inserir coluna antes', icone: 'voltar', aoEscolher: fazer(b => inserirColuna(b, x), y, x) }, { texto: 'Inserir coluna depois', icone: 'avancar', aoEscolher: fazer(b => inserirColuna(b, x + 1), y, x + 1) }],
    [x > 0 && { texto: 'Mover para a esquerda', icone: 'voltar', aoEscolher: fazer(b => moverColuna(b, x, x - 1), y, x - 1) }, x < colunas - 1 && { texto: 'Mover para a direita', icone: 'avancar', aoEscolher: fazer(b => moverColuna(b, x, x + 1), y, x + 1) }],
    [{ texto: 'Alinhar à esquerda', icone: 'alinhar-esquerda', aoEscolher: fazer(b => alinharColuna(b, x, 'left'), y, x) }, { texto: 'Centralizar', icone: 'alinhar-centro', aoEscolher: fazer(b => alinharColuna(b, x, 'center'), y, x) }, { texto: 'Alinhar à direita', icone: 'alinhar-direita', aoEscolher: fazer(b => alinharColuna(b, x, 'right'), y, x) }],
    [colunas > 1 && { texto: 'Excluir coluna', icone: 'excluir', apaga: true, aoEscolher: fazer(b => excluirColuna(b, x), y, Math.min(x, colunas - 2)) }],
  ];
  return <>
    {lugar && alvo && <>
      <button type="button" className="rd-tabela__alca rd-tabela__alca--coluna" style={{ left: lugar.x }} aria-label={`Ações da coluna ${alvo.j + 1}`} title="Ações da coluna" aria-expanded={aberto?.tipo === 'coluna'} onClick={() => setAberto({ tipo: 'coluna', ...alvo })}><Reticencias tamanho={14} /></button>
      <button type="button" className="rd-tabela__alca rd-tabela__alca--linha" style={{ top: lugar.y }} aria-label={`Ações da linha ${alvo.i + 1}`} title="Ações da linha" aria-expanded={aberto?.tipo === 'linha'} onClick={() => setAberto({ tipo: 'linha', ...alvo })}><Reticencias tamanho={14} /></button>
    </>}
    <button type="button" className="rd-tabela__mais rd-tabela__mais--coluna" aria-label="Acrescentar coluna" title="Acrescentar coluna" onClick={fazer(b => inserirColuna(b, colunas), 0, colunas)}><span><Icone nome="mais" tamanho={14} /></span></button>
    <button type="button" className="rd-tabela__mais rd-tabela__mais--linha" aria-label="Acrescentar linha" title="Acrescentar linha" onClick={fazer(b => inserirLinha(b, linhas), linhas, 0)}><span><Icone nome="mais" tamanho={14} /></span></button>
    {aberto && lugar && (
      <div ref={menu} className="rd-tabela__menu" style={aberto.tipo === 'coluna' ? { left: `clamp(0px, ${lugar.x - 122}px, calc(100% - 244px))`, top: 14 } : { left: 10, top: lugar.y + 14 }}>
        <Menu rotulo={aberto.tipo === 'coluna' ? `Ações da coluna ${aberto.j + 1}` : `Ações da linha ${aberto.i + 1}`} grupos={acoes(aberto.tipo, aberto.i, aberto.j)} aoFechar={() => setAberto(null)} />
      </div>
    )}
  </>;
}
