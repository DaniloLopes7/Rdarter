interface Props<T extends string | number> { nome: string; valor: T; opcoes: readonly { valor: T; rotulo: string }[]; aoMudar: (valor: T) => void }

/** Um valor gravado fora das opções, por exemplo à mão no arquivo, continua aparecendo como está. */
export function LinhaDeEscolha<T extends string | number>({ nome, valor, opcoes, aoMudar }: Props<T>) {
  const todas = opcoes.some(o => o.valor === valor) ? opcoes : [{ valor, rotulo: String(valor).replace('.', ',') }, ...opcoes];
  return (
    <label className="rd-ajustes__escolha"><span>{nome}</span>
      <select className="rd-entrada" value={valor} onChange={e => { const nova = todas.find(o => String(o.valor) === e.target.value); if (nova) aoMudar(nova.valor); }}>
        {todas.map(o => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    </label>
  );
}
