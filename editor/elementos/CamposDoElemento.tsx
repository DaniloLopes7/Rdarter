import { camposDoHtml, rotuloDoCampo } from '../../nucleo/elemento';
import { Campo } from '../comum/Campo';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';

export function CamposDoElemento() {
  const html = usarRascunho(s => s.rascunho.html), exemplo = usarRascunho(s => s.rascunho.exemplo), nomes = camposDoHtml(html);
  if (!nomes.length) return null;
  return <>
    <Separador />
    <TituloDeSecao>Campos</TituloDeSecao>
    <p className="rd-campos__nota">Valores de exemplo. No documento, cada uso tem os seus.</p>
    <div className="rd-campos">
      {nomes.map(n => (
        <Campo key={n} nome={rotuloDoCampo(n)} etiqueta={`{{${n}}}`} valor={(Object.hasOwn(exemplo, n) && exemplo[n]) || ''} aoMudar={v => mudarRascunho(r => ({ exemplo: { ...r.exemplo, [n]: v } }), `campo:${n}`)} />
      ))}
    </div>
  </>;
}
