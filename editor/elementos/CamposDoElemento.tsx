import { camposDoHtml } from '../../nucleo/elemento';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { usarRascunho } from '../estado/rascunho';
import { CamposDoRascunho } from './CamposDoRascunho';

export function CamposDoElemento() {
  const html = usarRascunho(s => s.rascunho.html), nomes = camposDoHtml(html);
  if (!nomes.length) return null;
  return <>
    <Separador />
    <TituloDeSecao>Campos</TituloDeSecao>
    <p className="rd-campos__nota">Valores de exemplo. No documento, cada uso tem os seus. O botão Aa escolhe a fonte de um campo.</p>
    <div className="rd-campos">
      <CamposDoRascunho campos={nomes} />
    </div>
  </>;
}
