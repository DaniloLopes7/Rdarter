import { dimensoes } from '../../nucleo/geometria';
import { usarDocumento } from '../estado/documento';
import { usarInterface } from '../estado/interface';
import { margemDaBarra } from './BarraDaPagina';

/** O lugar de uma página que está longe da parte visível: o título, para quem navega por títulos, e uma folha em branco do mesmo tamanho. */
export function FolhaAEsperar({ secao, indice, altura }: { secao: string; indice: number; /** Em px. `null` na página livre, que tem a proporção do papel. */ altura: number | null }) {
  const pagina = usarDocumento(s => s.projeto?.pagina), fundo = usarDocumento(s => s.projeto?.secoes[indice]?.fundo ?? s.projeto?.pagina.fundo), zoom = usarInterface(s => s.zoomDaFolha);
  if (!pagina) return null;
  const papel = dimensoes(pagina);
  return <>
    <div className="rd-barra-pagina" id={`pagina-${secao}`} style={margemDaBarra(indice)}><h2>Página {indice + 1}</h2></div>
    <div
      className="rd-folha-a-esperar"
      style={{ background: fundo, ...(altura === null ? { width: `calc(min(100%, var(--largura-folha)) * ${zoom})`, aspectRatio: `${papel.largura} / ${papel.altura}` } : { maxWidth: 'var(--largura-folha)', height: altura }) }}
    />
  </>;
}
