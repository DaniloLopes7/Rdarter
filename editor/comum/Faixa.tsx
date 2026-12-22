import type { CSSProperties, ReactNode } from 'react';
import { Botao } from './Botao';
import { Icone } from './Icone';

export function Faixa({ tom, children, botao, aoClicar, style }: { tom: 'erro' | 'aviso'; children: ReactNode; botao?: string; aoClicar?: () => void; style?: CSSProperties }) {
  return (
    <div role="status" className={`rd-faixa rd-faixa--${tom}`} style={style}>
      <Icone nome={tom} tamanho={19} />
      <p>{children}</p>
      {botao && <Botao onClick={aoClicar}>{botao}</Botao>}
    </div>
  );
}
