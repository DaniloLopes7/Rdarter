import { useLayoutEffect, useRef } from 'react';
import { Editor } from '@tiptap/react';
import { formatar, gravarHtml, registrarEditor } from './editor-de-texto';
import { tomarEntrada } from './entrada';
import { EXTENSOES } from './extensoes';
import { ehTeclaDoApp } from './teclas-do-app';
import { doEditor, limparColagem, paraEditor } from './html-do-texto';

/** Troca só o pedaço que mudou, para o cursor acompanhar o texto em um desfazer. */
function sincronizar(editor: Editor, html: string) {
  const novo = editor.schema.nodeFromJSON(new Editor({ element: null, extensions: EXTENSOES, content: paraEditor(html), parseOptions: { preserveWhitespace: true } }).getJSON());
  const { doc, tr } = editor.state, de = doc.content.findDiffStart(novo.content);
  if (de === null) return;
  let { a, b } = doc.content.findDiffEnd(novo.content)!;
  const sobra = de - Math.min(a, b);
  if (sobra > 0) { a += sobra; b += sobra; }
  editor.view.dispatch(tr.replace(de, a, novo.slice(de, b)).setMeta('preventUpdate', true));
}

/** Texto em edição. Existe um por vez: o do bloco selecionado. */
export default function EditorDeTexto({ id, html, focar }: { id: string; html: string; focar: boolean }) {
  const caixa = useRef<HTMLDivElement>(null), editor = useRef<Editor>(null), emitido = useRef(html);
  useLayoutEffect(() => {
    const e = new Editor({
      element: { mount: caixa.current! }, extensions: EXTENSOES, content: paraEditor(emitido.current), injectCSS: false, parseOptions: { preserveWhitespace: true },
      editorProps: {
        attributes: { 'aria-label': 'Texto', class: 'rd-texto' }, transformPastedHTML: limparColagem,
        handleDOMEvents: { keydown: (_, t) => ehTeclaDoApp(t) && !t.isComposing },
        handleKeyDown: (_, t) => {
          const formato = (t.ctrlKey || t.metaKey) && !t.altKey && !t.shiftKey && ({ b: 'negrito', i: 'italico', u: 'sublinhado' } as const)[t.key.toLowerCase()];
          if (formato) { t.preventDefault(); formatar(id, formato); return true; }
          return false;
        },
      },
      onUpdate: ({ editor: q }) => { emitido.current = doEditor(q.getHTML()); gravarHtml(id, emitido.current); },
    });
    editor.current = e;
    const parar = registrarEditor(id, e), entrada = tomarEntrada(id, caixa.current!);
    if (entrada) {
      const em = (p: { x: number; y: number }) => e.view.posAtCoords({ left: p.x, top: p.y })?.pos ?? e.state.doc.content.size;
      e.commands.setTextSelection({ from: em(entrada.de), to: em(entrada.ate) });
    } else if (focar) e.commands.setTextSelection(e.state.doc.content.size);
    if (entrada || focar) e.view.focus();
    return () => { parar(); e.destroy(); };
  }, [id, focar]);
  useLayoutEffect(() => {
    if (html === emitido.current || !editor.current) return;
    emitido.current = html;
    sincronizar(editor.current, html);
  }, [html]);
  return <div ref={caixa} data-desfazer-do-app="" />;
}
