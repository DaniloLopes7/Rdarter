import { memo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { Elemento } from '../../nucleo/tipos';
import type { NomeDeIcone } from '../comum/Icone';
import { ItemDaLista } from '../comum/ItemDaLista';
import { inserirElemento } from '../estado/acoes';
import { iconeDoItem } from '../elementos/icones-de-item';
import type { Arraste } from '../pagina/arraste';
import { abrirMenuDoElemento } from '../janelas/abrirMenuDoElemento';

/** Código que desenha um gráfico mostra o ícone de gráfico, como o elemento "Gráfico de barras" que vem com o app. */
export function iconeDoElemento(e: Elemento): NomeDeIcone {
  if (e.tipo === 'html') return 'elemento';
  if (e.tipo === 'funcao') return iconeDoItem(e.icone);
  if (e.bloco.tipo === 'codigo') return /\b(barplot|plot|hist|boxplot|pie|curve|ggplot)\s*\(/.test(e.bloco.r) ? 'grafico' : 'codigo';
  return e.bloco.tipo === 'texto' && e.bloco.estilo?.negrito ? 'titulo' : e.bloco.tipo;
}

export const ItemDeElemento = memo(function ItemDeElemento({ elemento, aceso }: { elemento: Elemento; aceso: boolean }) {
  const icone = iconeDoElemento(elemento);
  const arraste: Arraste = { tipo: 'novo', nome: elemento.rotulo, icone, soltar: destino => inserirElemento(elemento, destino) };
  const { setNodeRef, listeners } = useDraggable({ id: `elemento:${elemento.nome}`, data: arraste });
  return <ItemDaLista ref={setNodeRef} {...listeners} onKeyDown={undefined} icone={icone} texto={elemento.rotulo} title={elemento.rotulo} aceso={aceso} onClick={() => inserirElemento(elemento)} onContextMenu={e => abrirMenuDoElemento(e, elemento)} />;
});
