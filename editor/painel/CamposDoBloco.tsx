import { camposDoHtml, comFonteNoCampo, rotuloDoCampo } from '../../nucleo/elemento';
import type { BlocoElemento } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { CampoComFonte } from '../comum/CampoComFonte';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { editarElemento } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { mudarBloco } from './mudar-bloco';

/** Valores dos campos do elemento, só neste uso. */
export function CamposDoBloco({ bloco: b }: { bloco: BlocoElemento }) {
  const e = usarBiblioteca(s => s.elementos.find(q => q.nome === b.modelo)), html = b.copia?.html ?? (e?.tipo === 'html' ? e.html : ''), doElemento = b.copia?.fontes ?? (e?.tipo === 'html' ? e.fontes : undefined), campos = camposDoHtml(html);
  return <>
    <TituloDeSecao>Campos</TituloDeSecao>
    <p className="rd-painel__ajuda">{campos.length ? 'Valem só para este uso no documento.' : 'Este elemento não tem campos.'}</p>
    <div className="rd-painel__campos">
      {campos.map((c, i) => <CampoComFonte key={c} id={i ? undefined : 'editar-aqui'} nome={rotuloDoCampo(c)} valor={b.campos[c] ?? ''} data-desfazer-do-app="" aoMudar={v => mudarBloco(b.id, { campos: { ...b.campos, [c]: v } }, `campo-${c}`)} fonte={b.fontes?.[c] ?? doElemento?.[c]} aoMudarFonte={f => mudarBloco(b.id, { fontes: comFonteNoCampo(b.fontes, c, f) })} />)}
    </div>
    {e && <Botao className="rd-painel__inteiro" icone="editar" onClick={() => editarElemento(e.nome)}>Editar HTML e CSS</Botao>}
  </>;
}
