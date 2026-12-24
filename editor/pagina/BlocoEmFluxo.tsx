import { memo, useEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { Bloco } from '../../nucleo/tipos';
import { registrarAtalhos } from '../atalhos';
import { Conteudo } from '../blocos/Conteudo';
import { classes } from '../comum/classes';
import { abrirMenu, fecharMenu, selecionar, usarInterface } from '../estado/interface';
import { AcoesDoBloco } from './AcoesDoBloco';
import { usarFocoQueFica } from './usarFocoQueFica';
import type { LugarDoArraste } from './arraste';
import { NOMES_DOS_BLOCOS } from './icone-do-bloco';

interface Props { bloco: Bloco; secao: string; indice: number; ultimo: boolean; aDireita: boolean }

const CAMPO = '[contenteditable=true], textarea, input';

/** Bloco da página em fluxo: seleção, alça, menu e marca de onde o arraste vai soltar. */
export const BlocoEmFluxo = memo(function BlocoEmFluxo({ bloco, secao, indice, ultimo, aDireita }: Props) {
  const { id } = bloco, meia = bloco.largura === 'meia', caixa = useRef<HTMLDivElement>(null);
  const selecionado = usarInterface(s => s.selecao.includes(id)), comMenu = usarInterface(s => s.menu?.tipo === 'bloco' && s.menu.id === id);
  const soltar = usarInterface(s => s.lugar?.secao !== secao ? '' : s.lugar.indice === indice ? 'antes' : ultimo && s.lugar.indice === indice + 1 ? 'depois' : '');
  const { setNodeRef } = useDroppable({ id: `bloco:${id}`, data: { tipo: 'bloco', secao, indice, meia } satisfies LugarDoArraste });

  usarFocoQueFica(caixa, id);

  // Esc sai do texto e deixa o foco no bloco, de onde Delete e Alt+setas valem para ele.
  useEffect(() => !selecionado ? undefined : registrarAtalhos((e, digitando) => {
    if (e.key !== 'Escape' || !digitando || !caixa.current?.contains(e.target as Node)) return false;
    caixa.current.focus({ preventScroll: true });
    return true;
  }), [selecionado]);

  const clicar = () => { if (!selecionado) selecionar([id], secao); else if (comMenu) fecharMenu(); };
  // Só o foco do teclado seleciona: o do mouse chega antes do clique e trocaria o conteúdo no meio dele.
  const focar = (e: FocusEvent) => { if (!selecionado && e.target.matches(':focus-visible') && e.target === e.currentTarget) selecionar([id], secao); };
  const tecla = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
    const campo = caixa.current?.querySelector<HTMLElement>(`.rd-caixa :is(${CAMPO})`);
    if (campo) { e.preventDefault(); campo.focus(); }
  };
  const menu = (e: MouseEvent) => {
    e.preventDefault();
    if (!selecionado) selecionar([id], secao);
    abrirMenu({ tipo: 'bloco', id });
  };
  return (
    <div
      ref={no => { caixa.current = no; setNodeRef(no); }} id={`bloco-${id}`} tabIndex={0} role="group" aria-label={NOMES_DOS_BLOCOS[bloco.tipo]}
      className={classes('rd-bloco', meia && 'rd-bloco--meia', selecionado && 'rd-bloco--selecionado', comMenu && 'rd-bloco--menu', soltar && `rd-bloco--soltar-${soltar}`, soltar && meia && (aDireita || soltar === 'depois') && 'rd-bloco--soltar-ao-lado')}
      onClick={clicar} onFocus={focar} onKeyDown={tecla} onContextMenu={menu}
    >
      <Conteudo bloco={bloco} ativo={selecionado} />
      {selecionado && <AcoesDoBloco bloco={bloco} comMenu={comMenu} />}
    </div>
  );
});
