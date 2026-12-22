/** "/home/ana/Documentos/RDarter" vira "Documentos/RDarter". O caminho inteiro fica na dica. */
export function caminhoCurto(caminho: string): string {
  const partes = caminho.split(/[\\/]/), i = partes.findIndex(p => /^(documentos|documents|meus documentos)$/i.test(p));
  return i < 0 ? caminho : partes.slice(i).filter(Boolean).join('/');
}
