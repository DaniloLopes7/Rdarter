import { useMemo } from 'react';
import type { BlocoElemento } from '../../nucleo/tipos';
import { usarBiblioteca } from '../estado/biblioteca';
import { ElementoIsolado } from './ElementoIsolado';

/** Vale a cópia do projeto; a biblioteca só entra quando o bloco não tem cópia. `preencherMoldura` estica na página livre. */
export function Elemento({ bloco, preencherMoldura }: { bloco: BlocoElemento; preencherMoldura?: boolean }) {
  const modelo = usarBiblioteca(s => bloco.copia ? undefined : s.elementos.find(e => e.nome === bloco.modelo));
  const fonte = bloco.copia ?? (modelo?.tipo === 'html' ? modelo : null);
  const fontes = useMemo(() => ({ ...fonte?.fontes, ...bloco.fontes }), [fonte?.fontes, bloco.fontes]);
  if (!fonte) return <div role="status" className="rd-faixa rd-faixa--aviso">O elemento “{bloco.modelo}” não está na biblioteca nem no projeto.</div>;
  return <ElementoIsolado html={fonte.html} css={fonte.css} campos={bloco.campos} exemplo={fonte.exemplo} fontes={fontes} cheio={preencherMoldura} />;
}
