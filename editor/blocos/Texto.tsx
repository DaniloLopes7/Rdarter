import type { BlocoTexto } from '../../nucleo/tipos';
import { TextoParado } from './TextoParado';
import { sobDemanda } from './sobDemanda';

export const editorDeTexto = sobDemanda(() => import('./EditorDeTexto'));

export function Texto({ bloco, ativo }: { bloco: BlocoTexto; ativo: boolean }) {
  const Editor = editorDeTexto.usar(ativo)?.modulo;
  return Editor ? <Editor id={bloco.id} html={bloco.html} focar={!!bloco.moldura} /> : <TextoParado id={bloco.id} html={bloco.html} aoAproximar={editorDeTexto.carregar} />;
}
