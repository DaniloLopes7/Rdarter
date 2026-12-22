/** Mensagem técnica, fechada até a pessoa pedir. */
export function Detalhes({ partes }: { partes: (string | undefined)[] }) {
  const cheias = partes.filter(p => p?.trim());
  return cheias.length ? <details className="rd-detalhes"><summary>Ver detalhes</summary><pre tabIndex={0}>{cheias.join('\n\n')}</pre></details> : null;
}
