import { useDraggable } from '@dnd-kit/core';
import type { KeyboardEvent } from 'react';
import type { Bloco } from '../../nucleo/tipos';
import { Pega } from '../comum/Pega';
import { Reticencias } from '../comum/Reticencias';
import { moverUmLugar } from '../estado/acoes';
import { abrirMenu, fecharMenu } from '../estado/interface';
import { MenuDoBloco } from './MenuDoBloco';
import type { Arraste } from './arraste';
import { NOMES_DOS_BLOCOS, iconeDoBloco } from './icone-do-bloco';

/** Alça à esquerda e ⋯ à direita. Só existem no bloco selecionado. */
export function AcoesDoBloco({ bloco, comMenu }: { bloco: Bloco; comMenu: boolean }) {
  const { id } = bloco;
  const { setNodeRef, listeners } = useDraggable({ id: `alca:${id}`, data: { tipo: 'bloco', id, nome: NOMES_DOS_BLOCOS[bloco.tipo], icone: iconeDoBloco(bloco) } satisfies Arraste });
  const tecla = (e: KeyboardEvent) => {
    const sentido = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!sentido || e.altKey) return;
    e.preventDefault();
    moverUmLugar(id, sentido);
  };
  return <>
    <button ref={setNodeRef} type="button" className="rd-bloco__alca" aria-label="Arrastar para reordenar" title="Arraste para reordenar" {...listeners} onKeyDown={tecla}><Pega /></button>
    <button type="button" className="rd-bloco__acoes" aria-label="Ações do bloco" title="Ações" aria-expanded={comMenu} onClick={e => { e.stopPropagation(); if (comMenu) fecharMenu(); else abrirMenu({ tipo: 'bloco', id }); }}><Reticencias /></button>
    {comMenu && <MenuDoBloco bloco={bloco} />}
  </>;
}
