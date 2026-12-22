import { useRef, useState, type FormEvent } from 'react';
import { Botao } from '../comum/Botao';
import { Campo } from '../comum/Campo';
import { responder, type Pergunta as Dados } from '../estado/interface';
import { usarFocoPreso } from './usarFocoPreso';

/** A moldura só monta este componente com uma pergunta em `interface.pergunta`. */
export function Pergunta({ pergunta: p }: { pergunta: Dados }) {
  const caixa = useRef<HTMLFormElement>(null), [valores, setValores] = useState<Record<string, string>>({}), [conferido, setConferido] = useState(false);
  usarFocoPreso(caixa);
  const problema = (nome: string) => conferido ? p.conferir?.(valores[nome]?.trim() ?? '') ?? null : null;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const limpos = Object.fromEntries((p.campos ?? []).map(c => [c.nome, valores[c.nome]?.trim() ?? '']));
    const errado = p.campos?.find(c => p.conferir?.(limpos[c.nome]!));
    if (!errado) return responder('sim', limpos);
    setConferido(true);
    caixa.current?.querySelector<HTMLInputElement>(`input[name="${errado.nome}"]`)?.focus();
  };
  return (
    <div className="rd-veu rd-veu--pergunta">
      <form ref={caixa} onSubmit={enviar} noValidate tabIndex={-1} style={{ outline: 0 }} className="rd-pergunta" role="alertdialog" aria-modal="true" aria-labelledby="pergunta-titulo" aria-describedby="pergunta-texto">
        <h2 id="pergunta-titulo">{p.titulo}</h2>
        <p id="pergunta-texto">{p.texto}</p>
        {p.campos?.map((c, i) => {
          const erro = problema(c.nome);
          return (
            <div key={c.nome} className="rd-pergunta__campo">
              <Campo name={c.nome} nome={c.rotulo} etiqueta={c.nome} valor={valores[c.nome] ?? ''} aoMudar={v => setValores(a => ({ ...a, [c.nome]: v }))} data-foco={i === 0 || undefined} autoComplete="off" spellCheck={false} aria-invalid={!!erro} aria-describedby={erro ? `erro-${c.nome}` : undefined} />
              {erro && <span id={`erro-${c.nome}`} role="alert">{erro}</span>}
            </div>
          );
        })}
        <div className="rd-pergunta__acoes">
          <Botao grande type="button" onClick={() => responder('nao')}>{p.nao}</Botao>
          {p.outra && <Botao grande type="button" onClick={() => responder('outra')}>{p.outra.texto}</Botao>}
          <Botao grande type="submit" variante={p.apaga ? 'apaga' : 'principal'}>{p.sim}</Botao>
        </div>
      </form>
    </div>
  );
}
