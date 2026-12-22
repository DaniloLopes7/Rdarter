import { Extension, type Extensions } from '@tiptap/react';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import Subscrito from '@tiptap/extension-subscript';
import Sobrescrito from '@tiptap/extension-superscript';
import StarterKit from '@tiptap/starter-kit';

/** O trecho continua marcado na tela enquanto a pessoa usa o painel. */
const TrechoVisivel = Extension.create({
  name: 'trechoVisivel',
  addProseMirrorPlugins() {
    const { editor } = this;
    return [new Plugin({
      props: {
        decorations({ doc, selection }) {
          return selection.empty || editor.isFocused ? null : DecorationSet.create(doc, [Decoration.inline(selection.from, selection.to, { class: 'rd-trecho' })]);
        },
      },
    })];
  },
});

/** Só os formatos da seção 5.5. O desfazer é o do documento, e Ctrl+Enter fica livre para Testar. */
export const EXTENSOES: Extensions = [
  StarterKit.configure({
    blockquote: false, code: false, codeBlock: false, heading: false, horizontalRule: false, undoRedo: false, trailingNode: false, gapcursor: false, dropcursor: false,
    link: { openOnClick: false, autolink: false, linkOnPaste: true, protocols: ['http', 'https', 'mailto'], HTMLAttributes: { target: null, rel: null, class: null } },
    hardBreak: { keepMarks: true },
  }),
  Subscrito, Sobrescrito, TrechoVisivel,
];
