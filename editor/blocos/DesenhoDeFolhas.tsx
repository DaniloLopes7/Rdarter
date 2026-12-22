import { useMemo } from 'react';
import { enderecoDasFolhas } from '../../nucleo/folhas';
import type { BlocoFolhas } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';

/** O mesmo desenho em vetor do PDF. */
export function DesenhoDeFolhas({ bloco }: { bloco: BlocoFolhas }) {
  const src = useMemo(() => enderecoDasFolhas(bloco), [bloco]);
  return src ? <img className="rd-imagem--moldura" src={src} alt="Desenho de folhas" draggable={false} />
    : <span className="rd-imagem--vazia" data-so-no-editor=""><Icone nome="folhas" tamanho={26} />Clique em “Gerar outra” no painel</span>;
}
