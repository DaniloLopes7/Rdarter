import { useState } from 'react';
import { lerEndereco } from '../blocos/html-do-texto';
import { Botao } from '../comum/Botao';
import { Campo } from '../comum/Campo';

/** `null` em `aoEscolher` tira o link. */
export function EnderecoDoLink({ atual, aoEscolher, aoFechar }: { atual: string; aoEscolher: (endereco: string | null) => void; aoFechar: () => void }) {
  const [valor, setValor] = useState(atual), [erro, setErro] = useState(false);
  const aplicar = () => { const e = lerEndereco(valor); if (e) aoEscolher(e); else setErro(true); };
  return (
    <form className="rd-painel__link" noValidate onSubmit={e => { e.preventDefault(); aplicar(); }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); aoFechar(); } }}>
      <Campo nome="Endereço do link" autoFocus valor={valor} placeholder="https://exemplo.com" aria-invalid={erro} aoMudar={v => { setValor(v); setErro(false); }} />
      {erro && <p role="alert" className="rd-painel__erro">Escreva um endereço da web ou um e-mail.</p>}
      <Botao type="submit" variante="principal">Aplicar</Botao>
      {atual && <Botao onClick={() => aoEscolher(null)}>Tirar o link</Botao>}
    </form>
  );
}
