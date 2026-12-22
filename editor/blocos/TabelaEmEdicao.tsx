import { useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, BlocoTabela } from '../../nucleo/tipos';
import { mudarDocumento } from '../estado/documento';
import { ControlesDaTabela } from './ControlesDaTabela';
import { tomarEntrada } from './entrada';
import { colarCelulas, escreverCelula, gradeDaTabela, lerColagem, totalDeColunas } from './tabela';

const campo = (caixa: Element | null, i: number, j: number) => caixa?.querySelector<HTMLTextAreaElement>(`[data-celula="${i}-${j}"]`) ?? null;

/** Uma célula por campo de texto. Os controles de linha e coluna seguem a célula em uso ou sob o ponteiro. */
export function TabelaEmEdicao({ bloco }: { bloco: BlocoTabela }) {
  const caixa = useRef<HTMLDivElement>(null), [celula, setCelula] = useState<{ i: number; j: number } | null>(null);
  const { id, linhas } = bloco, n = totalDeColunas(linhas), livre = !!bloco.moldura;
  const mudar = (f: (b: BlocoTabela) => BlocoTabela, etiqueta?: string) => mudarDocumento(p => trocarBloco(p, id, b => b.tipo === 'tabela' ? f(b) : b as Bloco), etiqueta);
  const marcar = (i: number, j: number) => setCelula(c => c?.i === i && c.j === j ? c : { i, j });

  useLayoutEffect(() => {
    const entrada = tomarEntrada(id, caixa.current!);
    if (!entrada && !livre) return;
    const { x, y } = entrada?.ate ?? { x: 0, y: 0 };
    const alvo = (entrada && document.elementsFromPoint(x, y).find((e): e is HTMLTextAreaElement => e instanceof HTMLTextAreaElement && !!caixa.current?.contains(e))) || (entrada ? null : campo(caixa.current, 0, 0));
    if (!alvo) return;
    const onde = entrada && document.caretPositionFromPoint(x, y);
    alvo.focus();
    const em = onde && (onde.offsetNode === alvo || alvo.contains(onde.offsetNode)) ? onde.offset : alvo.value.length;
    alvo.setSelectionRange(em, em);
  }, [id, livre]);

  const tecla = (e: KeyboardEvent<HTMLTextAreaElement>, i: number, j: number) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
    const { selectionStart: de, selectionEnd: ate, value } = e.currentTarget, parado = de === ate;
    const passo = e.key === 'Enter' ? (e.shiftKey ? -1 : 1) : parado && e.key === 'ArrowDown' && ate === value.length ? 1 : parado && e.key === 'ArrowUp' && de === 0 ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const alvo = campo(caixa.current, i + passo, j);
    alvo?.focus();
    alvo?.select();
  };
  const colar = (e: ClipboardEvent, i: number, j: number) => {
    const novas = lerColagem(e.clipboardData.getData('text/plain'));
    if (!novas) return;
    e.preventDefault();
    mudar(b => colarCelulas(b, i, j, novas));
  };
  return (
    <div ref={caixa} className="rd-tabela rd-tabela--edicao" data-desfazer-do-app="" onPointerLeave={() => { if (!caixa.current?.contains(document.activeElement)) setCelula(null); }}>
      <div role="table" aria-label="Tabela">
        {linhas.map((linha, i) => (
          <div key={i} role="row" className="rd-tabela__linha" data-linha={i} style={gradeDaTabela(n)}>
            {Array.from({ length: n }, (_, j) => (
              <div key={j} role={i ? 'cell' : 'columnheader'} className="rd-tabela__celula" onPointerEnter={() => marcar(i, j)}>
                <textarea
                  rows={1} data-celula={`${i}-${j}`} aria-label={`Linha ${i + 1}, coluna ${j + 1}`} value={linha[j] ?? ''} style={{ textAlign: bloco.alinhamentos?.[j] }}
                  onFocus={() => marcar(i, j)} onKeyDown={e => tecla(e, i, j)} onPaste={e => colar(e, i, j)}
                  onChange={e => { const texto = e.target.value.replace(/\s*\n\s*/g, ' '); mudar(b => escreverCelula(b, i, j, texto), `${id}:c${i}-${j}`); }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <ControlesDaTabela bloco={bloco} caixa={caixa} celula={celula && celula.i < linhas.length && celula.j < n ? celula : null} aoMudar={mudar} aoIr={(i, j) => { setCelula({ i, j }); requestAnimationFrame(() => campo(caixa.current, i, j)?.focus()); }} />
    </div>
  );
}
