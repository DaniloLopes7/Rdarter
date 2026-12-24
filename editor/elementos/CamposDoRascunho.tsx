import { useMemo } from 'react';
import { tiposDosCampos } from '../../nucleo/dados-do-campo';
import { comFonteNoCampo } from '../../nucleo/elemento';
import { CampoDoElemento } from '../campos/CampoDoElemento';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';

/** Valores de exemplo dos campos pedidos: todos os do elemento ou só os da peça selecionada. */
export function CamposDoRascunho({ campos, idDoPrimeiro }: { campos: readonly string[]; idDoPrimeiro?: string }) {
  const html = usarRascunho(s => s.rascunho.html), exemplo = usarRascunho(s => s.rascunho.exemplo), fontes = usarRascunho(s => s.rascunho.fontes), tipos = useMemo(() => tiposDosCampos(html), [html]);
  return campos.map((n, i) => (
    <CampoDoElemento key={n} id={i ? undefined : idDoPrimeiro} campo={n} tipo={tipos[n] ?? 'texto'} comEtiqueta valor={(Object.hasOwn(exemplo, n) && exemplo[n]) || ''} aoMudar={v => mudarRascunho(r => ({ exemplo: { ...r.exemplo, [n]: v } }), `campo:${n}`)} fonte={fontes?.[n]} aoMudarFonte={f => mudarRascunho(r => ({ fontes: comFonteNoCampo(r.fontes, n, f) }))} />
  ));
}
