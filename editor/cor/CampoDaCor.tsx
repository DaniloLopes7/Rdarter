import { useState, type CSSProperties } from 'react';

interface Props {
  nome: string;
  valor: string;
  /** Devolve falso, ou nada muda, quando o texto ainda não é um valor. */
  aoDigitar: (texto: string) => void;
  antes?: string;
  depois?: string;
  numerico?: boolean;
  maximoDeLetras?: number;
  largura?: number;
  baixo?: boolean;
}

/** Enquanto a pessoa digita, mostra o que ela digitou. Um valor incompleto não altera a cor. */
export function CampoDaCor({ nome, valor, aoDigitar, antes, depois, numerico, maximoDeLetras, largura, baixo }: Props) {
  const [digitado, setDigitado] = useState<string | null>(null), estilo: CSSProperties = { width: largura, height: baixo ? 36 : undefined };
  return (
    <label className={antes ? 'rd-campo-da-cor rd-campo-da-cor--justo' : 'rd-campo-da-cor'} style={estilo}>
      {antes}
      <input
        aria-label={nome} inputMode={numerico ? 'numeric' : undefined} spellCheck={false} maxLength={maximoDeLetras} value={digitado ?? valor}
        onChange={e => { setDigitado(e.target.value); aoDigitar(e.target.value.trim()); }}
        onBlur={() => setDigitado(null)} onKeyDown={e => { if (e.key === 'Enter') setDigitado(null); }}
      />
      {depois}
    </label>
  );
}
