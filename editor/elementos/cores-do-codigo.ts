import { syntaxTree } from '@codemirror/language';
import { RangeSetBuilder, type Extension } from '@codemirror/state';
import { Decoration, MatchDecorator, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view';

/** Mesmas classes do CodigoR: n (nome), t (texto e número), a (estrutura), c (comentário). */
const HTML: Readonly<Record<string, string>> = {
  StartTag: 'a', StartCloseTag: 'a', EndTag: 'a', SelfClosingEndTag: 'a', TagName: 'a', MismatchedCloseTag: 'a', IncompleteCloseTag: 'a',
  AttributeName: 'n', AttributeValue: 't', UnquotedAttributeValue: 't', Comment: 'c',
};
const CSS: Readonly<Record<string, string>> = {
  ClassName: 'a', IdName: 'a', AtKeyword: 'a', PropertyName: 'n', TagName: 'n', Callee: 'n', VariableName: 'n', ValueName: 'n',
  NumberLiteral: 't', ColorLiteral: 't', StringLiteral: 't', Comment: 'c',
};
const MARCAS = Object.fromEntries(['n', 't', 'a', 'c'].map(c => [c, Decoration.mark({ class: c })]));

function pintar(view: EditorView, classes: Readonly<Record<string, string>>): DecorationSet {
  const partes = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(view.state).iterate({
      from, to,
      enter(no) {
        const classe = Object.hasOwn(classes, no.name) ? classes[no.name] : undefined;
        if (!classe || no.from === no.to) return;
        // O ponto e a cerquilha do seletor são um nó à parte, antes do nome.
        const de = no.name === 'ClassName' || no.name === 'IdName' ? no.from - 1 : no.from;
        partes.add(de, no.to, MARCAS[classe]!);
        return false;
      },
    });
  }
  return partes.finish();
}

const campos = new MatchDecorator({ regexp: /\{\{.*?\}\}/g, decoration: Decoration.mark({ class: 'campo' }) });

export function coresDoCodigo(aba: 'html' | 'css'): Extension {
  const classes = aba === 'html' ? HTML : CSS;
  const sintaxe = ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    constructor(view: EditorView) { this.decorations = pintar(view, classes); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) this.decorations = pintar(u.view, classes); }
  }, { decorations: p => p.decorations });
  if (aba === 'css') return sintaxe;
  return [sintaxe, ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    constructor(view: EditorView) { this.decorations = campos.createDeco(view); }
    update(u: ViewUpdate) { this.decorations = campos.updateDeco(u, this.decorations); }
  }, { decorations: p => p.decorations })];
}
