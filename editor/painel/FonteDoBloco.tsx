import { useCallback, useRef, useState } from 'react';
import { familiaCss } from '../../nucleo/fontes';
import { Cartao } from '../comum/Cartao';
import { Icone } from '../comum/Icone';
import { ListaDeFontes } from './ListaDeFontes';

/** Cartão grande com a letra de amostra. O clique abre a lista. */
export function FonteDoBloco({ valor, aoMudar }: { valor: string; aoMudar: (nome: string) => void }) {
  const [aberta, setAberta] = useState(false), botao = useRef<HTMLButtonElement>(null);
  const fechar = useCallback(() => { setAberta(false); botao.current?.focus({ preventScroll: true }); }, []);
  return (
    <Cartao className="rd-letra-do-bloco">
      <span aria-hidden="true" style={{ fontFamily: familiaCss(valor) }}>Aa</span>
      <button ref={botao} type="button" className="rd-letra-do-bloco__escolha" aria-haspopup="dialog" aria-expanded={aberta} aria-label={`Fonte: ${valor}`} onClick={() => setAberta(true)}>
        <strong>Fonte</strong><span>{valor}<Icone nome="abrir-lista" tamanho={15} /></span>
      </button>
      {aberta && <ListaDeFontes valor={valor} aoFechar={fechar} aoEscolher={n => { aoMudar(n); fechar(); }} />}
    </Cartao>
  );
}
