import { acharBloco } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { usarInterface } from '../estado/interface';
import { Documento } from './Documento';
import { PainelDoBloco } from './PainelDoBloco';
import { PainelDeVarios } from './PainelDeVarios';
import './painel.css';

/** Sem seleção, o documento. Com seleção, as propriedades dela. */
export function Painel() {
  const selecao = usarInterface(s => s.selecao), um = selecao.length === 1 ? selecao[0]! : null;
  const achado = usarDocumento(s => um && s.projeto ? acharBloco(s.projeto, um)?.bloco ?? null : null) as Bloco | null;
  if (achado) return <PainelDoBloco key={achado.id} bloco={achado} />;
  return selecao.length > 1 ? <PainelDeVarios ids={selecao} /> : <Documento />;
}
