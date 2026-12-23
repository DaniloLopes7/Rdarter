import { useDraggable } from '@dnd-kit/core';
import type { MouseEvent } from 'react';
import { Icone, type NomeDeIcone } from '../comum/Icone';
import type { Arraste } from '../pagina/arraste';

export function BlocoDaPaleta({ id, nome, icone, arraste, aoClicar, aceso, aoAbrirMenu }: { id?: string; nome: string; icone: NomeDeIcone; arraste: Arraste; aoClicar: () => void; aceso?: boolean; aoAbrirMenu?: (e: MouseEvent<HTMLElement>) => void }) {
  const { setNodeRef, listeners } = useDraggable({ id: `paleta:${id ?? nome}`, data: arraste });
  // Sem os atributos do dnd-kit: no teclado, Enter insere, que é o caminho mais curto.
  return <button ref={setNodeRef} type="button" {...listeners} onKeyDown={undefined} onClick={aoClicar} onContextMenu={aoAbrirMenu} title={id && nome} className={aceso ? 'rd-paleta__aceso' : undefined}><Icone nome={icone} tamanho={20} /><span className="rd-corta">{nome}</span></button>;
}
