import { useState, type KeyboardEvent } from 'react';

interface Props {
  letra: string;
  nome: string;
  valor: number;
  minimo?: number;
  maximo?: number;
  soLeitura?: boolean;
  /** Para o leitor de tela. Sem ela, milímetros. */
  unidade?: string;
  inteiro?: boolean;
  aoMudar: (valor: number) => void;
}

const formatar = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Uma casa decimal. Enquanto a pessoa digita, mostra o que ela digitou, e não o valor formatado. */
export function CampoNumerico({ letra, nome, valor, minimo = -Infinity, maximo = Infinity, soLeitura, unidade = 'em milímetros', inteiro, aoMudar }: Props) {
  const [digitado, setDigitado] = useState<string | null>(null);
  const aplicar = (n: number) => aoMudar(Math.round(Math.min(maximo, Math.max(minimo, n)) * (inteiro ? 1 : 10)) / (inteiro ? 1 : 10));
  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'Enter') setDigitado(null);
    const sentido = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (!sentido || soLeitura) return;
    e.preventDefault();
    setDigitado(null);
    aplicar(valor + sentido * (e.shiftKey ? 10 : 1));
  };
  return (
    <label className="rd-numero" title={nome}>
      {letra}
      <input
        inputMode="decimal" aria-label={unidade ? `${nome}, ${unidade}` : nome} readOnly={soLeitura} value={digitado ?? formatar(valor)}
        onChange={e => {
          setDigitado(e.target.value);
          const texto = e.target.value.trim().replace(',', '.');
          if (/^-?(\d+\.?\d*|\.\d+)$/.test(texto)) aplicar(Number(texto));
        }}
        onBlur={() => setDigitado(null)} onKeyDown={tecla}
      />
    </label>
  );
}
