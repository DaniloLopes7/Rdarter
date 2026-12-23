import { useDraggable } from '@dnd-kit/core';
import { Icone, type NomeDeIcone } from '../comum/Icone';
import type { Arraste } from '../pagina/arraste';

export function BlocoDaPaleta({ nome, icone, arraste, aoClicar }: { nome: string; icone: NomeDeIcone; arraste: Arraste; aoClicar: () => void }) {
  const { setNodeRef, listeners } = useDraggable({ id: `paleta:${nome}`, data: arraste });
  // Sem os atributos do dnd-kit: no teclado, Enter insere, que é o caminho mais curto.
  return <button ref={setNodeRef} type="button" {...listeners} onKeyDown={undefined} onClick={aoClicar}><Icone nome={icone} tamanho={20} /><span className="rd-corta">{nome}</span></button>;
}
