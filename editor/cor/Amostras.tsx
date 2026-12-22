interface Props { titulo: string; cores: readonly { nome: string; valor: string }[]; atual: string; aoEscolher: (valor: string) => void }

export function Amostras({ titulo, cores, atual, aoEscolher }: Props) {
  return (
    <div role="group" aria-label={titulo}>
      <div className="rd-cor__titulo">{titulo}</div>
      <div className="rd-cor__amostras">
        {cores.map(c => <button key={c.nome} type="button" aria-label={c.nome} title={c.nome} aria-pressed={c.valor === atual} style={{ background: c.valor }} onClick={() => aoEscolher(c.valor)} />)}
      </div>
    </div>
  );
}
