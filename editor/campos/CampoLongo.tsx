interface Props { nome: string; etiqueta?: string; valor: string; ajuda?: string; id?: string; codigo?: boolean; aoMudar: (valor: string) => void }

/** Texto de várias linhas, que cresce com o conteúdo. */
export function CampoLongo({ nome, etiqueta, valor, ajuda, id, codigo, aoMudar }: Props) {
  return (
    <label className="rd-campo">
      <span className="rd-campo__topo">{nome}{etiqueta && <span className="rd-campo__nome">{etiqueta}</span>}</span>
      <textarea id={id} className={codigo ? 'rd-entrada rd-entrada--longa rd-entrada--codigo' : 'rd-entrada rd-entrada--longa'} rows={3} spellCheck={!codigo} data-desfazer-do-app="" value={valor} onChange={e => aoMudar(e.target.value)} />
      {ajuda && <span className="rd-campo__ajuda">{ajuda}</span>}
    </label>
  );
}
