import { useState } from 'react';
import { enderecoDeArquivo } from '../../nucleo/contrato';
import type { BlocoImagem } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { usarDocumento } from '../estado/documento';
import { EscolherImagem } from './EscolherImagem';

const MARGENS = { left: undefined, center: '0 auto', right: '0 0 0 auto', justify: undefined };

/** Em fluxo, a largura e a legenda são do bloco. Na página livre, a imagem ocupa a moldura. */
export function Imagem({ bloco }: { bloco: BlocoImagem }) {
  const pasta = usarDocumento(s => s.pasta), src = bloco.arquivo && pasta ? enderecoDeArquivo(pasta, bloco.arquivo) : '';
  const [falhou, setFalhou] = useState(''), visivel = src && falhou !== src;
  if (bloco.moldura) {
    return visivel ? <img className="rd-imagem--moldura" src={src} alt={bloco.descricao ?? ''} draggable={false} style={{ objectFit: bloco.enquadramento === 'inteira' ? 'contain' : 'cover' }} onError={() => setFalhou(src)} />
      : <span className="rd-imagem--vazia" data-so-no-editor=""><Icone nome="imagem" tamanho={26} />{src ? 'Imagem não encontrada' : 'Escolha a imagem no painel'}</span>;
  }
  return <>
    {visivel && (
      <figure className="rd-imagem">
        <img src={src} alt={bloco.descricao ?? ''} draggable={false} style={{ width: `${bloco.larguraPorcento ?? 100}%`, margin: MARGENS[bloco.estilo?.alinhamento ?? 'left'], borderRadius: bloco.cantos }} onError={() => setFalhou(src)} />
        {bloco.legenda && <figcaption>{bloco.legenda}</figcaption>}
      </figure>
    )}
    <EscolherImagem id={bloco.id} tipo={visivel ? 'faixa' : 'area'} texto={visivel ? 'Trocar imagem' : src ? 'Imagem não encontrada. Escolher outra' : 'Escolher imagem'} />
  </>;
}
