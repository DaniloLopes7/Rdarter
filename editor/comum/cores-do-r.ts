import { RangeSetBuilder } from '@codemirror/state';
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view';
import { colorirR } from '../../nucleo/sintaxe';

const CORES: Partial<Record<string, Decoration>> = { n: Decoration.mark({ class: 'n' }), t: Decoration.mark({ class: 't' }), a: Decoration.mark({ class: 'a' }), c: Decoration.mark({ class: 'c' }) };
/** Mesma regra de cor do código parado, só nas linhas visíveis. */
function colorir(view: EditorView): DecorationSet {
  const b = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) for (let em = from; em <= to;) {
    const linha = view.state.doc.lineAt(em);
    let i = linha.from;
    for (const { texto, tipo } of colorirR(linha.text)) {
      const cor = tipo && CORES[tipo];
      if (cor) b.add(i, i + texto.length, cor);
      i += texto.length;
    }
    em = linha.to + 1;
  }
  return b.finish();
}
export const coresDoR = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = colorir(view); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.decorations = colorir(u.view); }
}, { decorations: v => v.decorations });
