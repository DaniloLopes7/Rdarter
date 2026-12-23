import type { MouseEvent } from 'react';
import type { Elemento } from '../../nucleo/tipos';
import { abrirMenu } from '../estado/interface';

const prender = (v: number, de: number, ate: number) => Math.min(Math.max(v, de), ate);

/** Clique direito na barra lateral ou na biblioteca. Pelo teclado, abre embaixo do item. */
export function abrirMenuDoElemento(e: MouseEvent<HTMLElement>, elemento: Elemento) {
  e.preventDefault(); e.stopPropagation();
  const janela = e.currentTarget.closest('.rd-janela')?.getBoundingClientRect(), r = e.currentTarget.getBoundingClientRect();
  if (!janela) return;
  const teclado = !e.clientX && !e.clientY, altura = elemento.tipo === 'funcao' ? 184 : elemento.tipo === 'html' ? 146 : 108;
  abrirMenu({
    tipo: 'elemento', nome: elemento.nome,
    x: prender((teclado ? r.left + 12 : e.clientX) - janela.left, 8, janela.width - 258), y: prender((teclado ? r.bottom : e.clientY) - janela.top, 8, janela.height - altura - 8),
  });
}
