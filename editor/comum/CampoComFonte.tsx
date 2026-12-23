import { useCallback, useRef, useState, type ComponentProps } from 'react';
import { familiaCss } from '../../nucleo/fontes';
import { ListaDeFontes } from '../painel/ListaDeFontes';
import { Campo } from './Campo';

interface Props extends ComponentProps<typeof Campo> {
  /** Sem ela, o campo segue a fonte do elemento. */
  fonte: string | undefined;
  /** `null` volta à fonte do elemento. */
  aoMudarFonte: (fonte: string | null) => void;
}

/** Campo de um elemento, com a fonte só dele no botão ao lado. */
export function CampoComFonte({ fonte, aoMudarFonte, ...campo }: Props) {
  const [aberta, setAberta] = useState(false), botao = useRef<HTMLButtonElement>(null);
  const fechar = useCallback(() => { setAberta(false); botao.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="rd-campo-com-fonte">
      <Campo {...campo} />
      <button ref={botao} type="button" className="rd-campo-com-fonte__botao" data-propria={fonte ? '' : undefined} aria-haspopup="dialog" aria-expanded={aberta} aria-label={`Fonte de ${campo.nome}: ${fonte ?? 'a do elemento'}`} title={fonte ? `Fonte: ${fonte}` : 'Escolher a fonte deste campo'} style={fonte ? { fontFamily: familiaCss(fonte) } : undefined} onClick={() => setAberta(true)}>Aa</button>
      {fonte && <small>Fonte: {fonte}</small>}
      {aberta && <ListaDeFontes valor={fonte ?? ''} padrao="Fonte do elemento" aoFechar={fechar} aoEscolher={n => { aoMudarFonte(n || null); fechar(); }} />}
    </div>
  );
}
