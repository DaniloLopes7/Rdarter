import { useEffect, useRef } from 'react';
import { defaultKeymap } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { Annotation, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';
import { StreamLanguage, indentUnit } from '@codemirror/language';
import { r } from '@codemirror/legacy-modes/mode/r';
import { coresDoR } from '../comum/cores-do-r';
import { coresDoCodigo } from './cores-do-codigo';
import { trechoMudado } from './trechoMudado';

const deFora = Annotation.define<boolean>();
const doisEspacos = (view: EditorView) => { view.dispatch(view.state.replaceSelection('  '), { userEvent: 'input', scrollIntoView: true }); return true; };

/** Sem histórico próprio: quem desfaz é o rascunho. Troque a `key` junto com a aba. */
export default function CaixaDeCodigo({ aba }: { aba: 'html' | 'css' | 'r' }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = new EditorView({
      parent: caixa.current!,
      state: EditorState.create({
        doc: usarRascunho.getState().rascunho[aba],
        extensions: [
          lineNumbers(), aba === 'r' ? [StreamLanguage.define(r), indentUnit.of('  '), coresDoR] : [aba === 'html' ? html({ autoCloseTags: false }) : css(), coresDoCodigo(aba)],
          keymap.of([{ key: 'Tab', run: doisEspacos }, ...defaultKeymap]),
          EditorState.lineSeparator.of('\n'),
          EditorView.contentAttributes.of({ 'aria-label': aba === 'r' ? 'Código R' : aba === 'html' ? 'Código HTML' : 'Código CSS', 'aria-description': 'Tab insere dois espaços. Para sair, aperte Esc e depois Tab.' }),
          EditorView.updateListener.of(u => {
            if (!u.docChanged || u.transactions.some(t => t.annotation(deFora))) return;
            const texto = u.state.doc.toString();
            mudarRascunho({ [aba]: texto }, aba);
          }),
        ],
      }),
    });
    const parar = usarRascunho.subscribe(s => {
      const atual = view.state.doc.toString(), novo = s.rascunho[aba];
      if (novo !== atual) view.dispatch({ changes: trechoMudado(atual, novo), annotations: deFora.of(true) });
    });
    return () => { parar(); view.destroy(); };
  }, [aba]);
  return <div ref={caixa} className="rd-caixa-de-codigo" data-desfazer-do-app="" />;
}
