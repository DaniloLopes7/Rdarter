import type { MouseEvent } from 'react';
import { Icone, type NomeDeIcone } from './Icone';

type Props = {
  nome: string;
  aoClicar: (e: MouseEvent<HTMLButtonElement>) => void;
  ligada?: boolean;
  /** Nome para o leitor de tela, quando uma palavra não basta. */
  rotulo?: string;
  title?: string;
  linha?: number;
} & ({ icone: NomeDeIcone; cor?: undefined } | { /** Mostra a cor atual no lugar do ícone. */ cor: string; icone?: undefined });

export function Ferramenta({ nome, icone, cor, ligada, rotulo, title, linha, aoClicar }: Props) {
  return (
    <div className="rd-ferramenta" style={linha ? { gridRow: linha } : undefined}>
      <button type="button" aria-label={rotulo ?? (cor === undefined ? nome : `Escolher cor: ${nome}`)} aria-pressed={ligada} title={title} onClick={aoClicar}>
        {icone ? <Icone nome={icone} tamanho={22} /> : <span className="rd-amostra" style={{ background: cor }} />}
      </button>
      {nome}
    </div>
  );
}
