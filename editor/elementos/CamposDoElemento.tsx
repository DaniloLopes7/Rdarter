import { camposDoHtml, comFonteNoCampo, rotuloDoCampo } from '../../nucleo/elemento';
import { CampoComFonte } from '../comum/CampoComFonte';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';

export function CamposDoElemento() {
  const html = usarRascunho(s => s.rascunho.html), exemplo = usarRascunho(s => s.rascunho.exemplo), fontes = usarRascunho(s => s.rascunho.fontes), nomes = camposDoHtml(html);
  if (!nomes.length) return null;
  return <>
    <Separador />
    <TituloDeSecao>Campos</TituloDeSecao>
    <p className="rd-campos__nota">Valores de exemplo. No documento, cada uso tem os seus. O botão Aa escolhe a fonte de um campo.</p>
    <div className="rd-campos">
      {nomes.map(n => (
        <CampoComFonte key={n} nome={rotuloDoCampo(n)} etiqueta={`{{${n}}}`} valor={(Object.hasOwn(exemplo, n) && exemplo[n]) || ''} aoMudar={v => mudarRascunho(r => ({ exemplo: { ...r.exemplo, [n]: v } }), `campo:${n}`)} fonte={fontes?.[n]} aoMudarFonte={f => mudarRascunho(r => ({ fontes: comFonteNoCampo(r.fontes, n, f) }))} />
      ))}
    </div>
  </>;
}
