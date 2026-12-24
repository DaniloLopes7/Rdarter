import { comUso, usoDoElemento } from '../../nucleo/blocos';
import { CAMPO_DO_CODIGO, tiposDosCampos } from '../../nucleo/dados-do-campo';
import { camposDoHtml, comFonteNoCampo } from '../../nucleo/elemento';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, UsoDoElemento } from '../../nucleo/tipos';
import { CampoDoElemento } from '../campos/CampoDoElemento';
import { Botao } from '../comum/Botao';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { editarElemento } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { mudarDocumento } from '../estado/documento';

const mudarUso = (id: string, f: (u: UsoDoElemento) => Partial<UsoDoElemento>, campo: string) => mudarDocumento(p => trocarBloco(p, id, b => { const uso = usoDoElemento(b); return uso ? comUso(b, f(uso)) : b; }), `${id}:campo-${campo}`);

/** Valores dos campos do elemento, ou da caixa do código, só neste uso. */
export function CamposDoBloco({ bloco: b }: { bloco: Bloco }) {
  const uso = usoDoElemento(b), e = usarBiblioteca(s => s.elementos.find(q => q.nome === uso?.modelo)), html = uso?.copia?.html ?? (e?.tipo === 'html' ? e.html : ''), doElemento = uso?.copia?.fontes ?? (e?.tipo === 'html' ? e.fontes : undefined);
  if (!uso) return null;
  // O código da caixa é o do próprio bloco, e não um campo.
  const campos = camposDoHtml(html).filter(c => b.tipo !== 'codigo' || c !== CAMPO_DO_CODIGO), tipos = tiposDosCampos(html);
  return <>
    <TituloDeSecao>{b.tipo === 'codigo' ? 'Campos da caixa' : 'Campos'}</TituloDeSecao>
    <p className="rd-painel__ajuda">{campos.length ? 'Valem só para este uso no documento.' : 'Este elemento não tem campos.'}</p>
    <div className="rd-painel__campos">
      {campos.map((c, i) => <CampoDoElemento key={c} campo={c} tipo={tipos[c] ?? 'texto'} id={i || b.tipo === 'codigo' ? undefined : 'editar-aqui'} valor={uso.campos[c] ?? ''} aoMudar={v => mudarUso(b.id, u => ({ campos: { ...u.campos, [c]: v } }), c)} fonte={uso.fontes?.[c] ?? doElemento?.[c]} aoMudarFonte={f => mudarUso(b.id, u => ({ fontes: comFonteNoCampo(u.fontes, c, f) }), `fonte-${c}`)} />)}
    </div>
    {e && <Botao className="rd-painel__inteiro" icone="editar" onClick={() => editarElemento(e.nome)}>Editar elemento</Botao>}
  </>;
}
