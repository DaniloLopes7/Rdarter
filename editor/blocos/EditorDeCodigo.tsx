import { useLayoutEffect, useRef } from 'react';
import { defaultKeymap } from '@codemirror/commands';
import { StreamLanguage, indentUnit } from '@codemirror/language';
import { r } from '@codemirror/legacy-modes/mode/r';
import { Annotation, Compartment, EditorSelection, EditorState, RangeSet, RangeSetBuilder, type Extension } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, ViewPlugin, gutterLineClass, keymap, lineNumbers, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { trocarBloco } from '../../nucleo/secoes';
import { colorirR } from '../../nucleo/sintaxe';
import type { Bloco } from '../../nucleo/tipos';
import { mudarDocumento } from '../estado/documento';
import { tomarEntrada } from './entrada';

interface Props { id: string; codigo: string; linhasComErro: readonly number[]; tamanho: number; idDoCampo?: string }

const deFora = Annotation.define<boolean>();
const CORES: Partial<Record<string, Decoration>> = { n: Decoration.mark({ class: 'n' }), t: Decoration.mark({ class: 't' }), a: Decoration.mark({ class: 'a' }), c: Decoration.mark({ class: 'c' }) };
const LINHA_COM_ERRO = Decoration.line({ class: 'rd-codigo__linha--erro' });
const NUMERO_COM_ERRO = new (class extends GutterMarker { override elementClass = 'rd-codigo__linha--erro'; })();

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
const cores = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = colorir(view); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.decorations = colorir(u.view); }
}, { decorations: v => v.decorations });

function marcarErros(linhas: readonly number[]): Extension {
  const inicio = (s: EditorState) => [...new Set(linhas)].filter(n => n > 0 && n <= s.doc.lines).sort((a, b) => a - b).map(n => s.doc.line(n).from);
  return [
    EditorView.decorations.compute(['doc'], s => Decoration.set(inicio(s).map(em => LINHA_COM_ERRO.range(em)))),
    gutterLineClass.compute(['doc'], s => RangeSet.of(inicio(s).map(em => NUMERO_COM_ERRO.range(em)))),
  ];
}

const aparencia = EditorView.theme({
  '&': { color: 'inherit', background: 'none' }, '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'inherit', lineHeight: 'inherit', overflowX: 'auto', scrollbarWidth: 'thin' },
  '.cm-content': { padding: '11px 0', caretColor: 'var(--tinta)' }, '.cm-line': { padding: '0 24px 0 0' },
  '.cm-gutters': { background: 'var(--fundo-janela)', border: '0', color: 'var(--tinta-fraca)' },
  '.cm-lineNumbers .cm-gutterElement': { width: '40px', minWidth: '40px', padding: '0 14px 0 0', textAlign: 'right' },
  '.cm-lineNumbers .cm-gutterElement.rd-codigo__linha--erro': { background: 'var(--erro-linha)', color: 'var(--erro)' },
});
/** Ctrl+Enter testa e Alt+setas movem o bloco: são do app. */
const teclas = defaultKeymap.filter(k => ![k.key, k.linux, k.win, k.mac].some(t => t && /^(Mod-Enter|Ctrl-Enter|(Shift-)?Alt-Arrow(Up|Down))$/.test(t)));

/** Código em edição. Sem histórico próprio: o desfazer é o do documento. */
export default function EditorDeCodigo({ id, codigo, linhasComErro, tamanho, idDoCampo }: Props) {
  const caixa = useRef<HTMLDivElement>(null), view = useRef<EditorView>(null), erros = useRef(new Compartment()), inicial = useRef({ codigo, linhasComErro });
  useLayoutEffect(() => {
    const v = view.current = new EditorView({
      parent: caixa.current!,
      state: EditorState.create({
        doc: inicial.current.codigo,
        extensions: [
          lineNumbers(), cores, erros.current.of(marcarErros(inicial.current.linhasComErro)), StreamLanguage.define(r), indentUnit.of('  '), keymap.of(teclas), aparencia,
          EditorView.contentAttributes.of({ 'aria-label': 'Código R', ...(idDoCampo && { id: idDoCampo }) }),
          EditorView.updateListener.of(u => {
            if (!u.docChanged || u.transactions.some(t => t.annotation(deFora))) return;
            const texto = u.state.doc.toString();
            mudarDocumento(p => trocarBloco(p, id, b => ({ ...b, r: texto } as Bloco)), `${id}:r`);
          }),
        ],
      }),
    });
    const entrada = tomarEntrada(id, caixa.current!);
    if (entrada) {
      const em = (p: { x: number; y: number }) => v.posAtCoords(p, false);
      v.dispatch({ selection: EditorSelection.single(em(entrada.de), em(entrada.ate)) });
      v.focus();
    }
    return () => { v.destroy(); view.current = null; };
  }, [id, idDoCampo]);
  useLayoutEffect(() => {
    const v = view.current;
    if (!v) return;
    const antes = v.state.doc.toString();
    if (antes === codigo) return;
    let de = 0, a = antes.length, b = codigo.length;
    while (de < a && de < b && antes[de] === codigo[de]) de++;
    while (a > de && b > de && antes[a - 1] === codigo[b - 1]) { a--; b--; }
    v.dispatch({ changes: { from: de, to: a, insert: codigo.slice(de, b) }, annotations: deFora.of(true) });
  }, [codigo]);
  useLayoutEffect(() => { view.current?.dispatch({ effects: erros.current.reconfigure(marcarErros(linhasComErro)) }); }, [linhasComErro]);
  useLayoutEffect(() => { view.current?.requestMeasure(); }, [tamanho]);
  return <div ref={caixa} className="rd-codigo rd-codigo--editor" data-desfazer-do-app="" style={tamanho === 14 ? undefined : { fontSize: tamanho, lineHeight: `${tamanho + 8}px` }} />;
}
