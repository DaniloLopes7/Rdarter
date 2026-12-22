import type { Editor } from '@tiptap/react';
import { create } from 'zustand';
import { acharBloco, aplicarEstilo } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Estilo } from '../../nucleo/tipos';
import { mudarDocumento, usarDocumento } from '../estado/documento';
import { doEditor, paraEditor } from './html-do-texto';

/** Formatos que também existem no estilo do bloco inteiro. */
export type FormatoDeEstilo = 'negrito' | 'italico' | 'sublinhado' | 'riscado';
/** Formatos que só existem dentro do texto. */
export type FormatoDeTrecho = 'lista' | 'numerada' | 'link' | 'subscrito' | 'sobrescrito' | 'codigo';
export type Formato = FormatoDeEstilo | FormatoDeTrecho;

const NOMES: Record<Formato, string> = {
  negrito: 'bold', italico: 'italic', sublinhado: 'underline', riscado: 'strike', lista: 'bulletList', numerada: 'orderedList', link: 'link', subscrito: 'subscript', sobrescrito: 'superscript', codigo: 'code',
};
const FORMATOS = Object.keys(NOMES) as Formato[];

interface EstadoDaEdicao {
  /** Bloco com o TipTap montado. */
  id: string | null;
  temTrecho: boolean;
  /** Formatos no cursor ou no trecho, separados por espaço: um texto só evita redesenhar o painel à toa. */
  ligados: string;
  /** Endereço do link em volta do cursor. */
  endereco: string;
}
const PARADO: EstadoDaEdicao = { id: null, temTrecho: false, ligados: '', endereco: '' };
/** O que o painel precisa saber do texto em edição. */
export const usarEdicaoDeTexto = create<EstadoDaEdicao>()(() => PARADO);

let atual: { id: string; editor: Editor } | null = null;

export function registrarEditor(id: string, editor: Editor): () => void {
  atual = { id, editor };
  anotar();
  editor.on('transaction', anotar);
  return () => { if (atual?.editor === editor) { atual = null; usarEdicaoDeTexto.setState(PARADO); } };
}
function anotar() {
  if (!atual) return;
  const { id, editor } = atual, antes = usarEdicaoDeTexto.getState();
  const agora: EstadoDaEdicao = {
    id, temTrecho: !editor.state.selection.empty, ligados: FORMATOS.filter(f => editor.isActive(NOMES[f])).join(' '), endereco: String(editor.getAttributes('link')['href'] ?? ''),
  };
  if (antes.id !== agora.id || antes.temTrecho !== agora.temTrecho || antes.ligados !== agora.ligados || antes.endereco !== agora.endereco) usarEdicaoDeTexto.setState(agora);
}

/** Formatar é um passo próprio do desfazer. `estilo` muda junto com o HTML, no mesmo passo. */
let formatando: { estilo?: Partial<Estilo> } | null = null;
function comoPasso(f: () => void, estilo?: Partial<Estilo>) {
  formatando = estilo ? { estilo } : {};
  try { f(); } finally { formatando = null; }
}
export function gravarHtml(id: string, html: string) {
  const estilo = formatando?.estilo;
  mudarDocumento(p => trocarBloco(p, id, b => {
    const novo = { ...b, html } as Bloco;
    return estilo ? aplicarEstilo(novo, estilo) : novo;
  }), formatando ? undefined : `${id}:html`);
}

const editorDe = (id: string) => atual?.id === id ? atual.editor : null;

/** Com trecho marcado, formata o trecho. Sem trecho, muda o estilo do bloco todo. */
export function formatar(id: string, formato: FormatoDeEstilo) {
  const { projeto } = usarDocumento.getState(), bloco = projeto && acharBloco(projeto, id)?.bloco, editor = editorDe(id);
  if (!bloco) return;
  const noBloco = !!bloco.estilo?.[formato];
  if (!editor || editor.state.selection.empty) return mudarDocumento(p => trocarBloco(p, id, b => aplicarEstilo(b, { [formato]: !noBloco })));
  const marca = NOMES[formato], { from, to } = editor.state.selection;
  if (!noBloco) return comoPasso(() => void editor.chain().toggleMark(marca).run());
  // O bloco inteiro já tem o formato: ele passa para o texto, e o trecho sai dele.
  comoPasso(() => void editor.chain().selectAll().setMark(marca).setTextSelection({ from, to }).unsetMark(marca).run(), { [formato]: false });
}

type Comando = (editor: Editor) => void;
/** Sem trecho marcado, vale para o texto inteiro. O cursor volta para onde estava. */
const noTrechoOuEmTudo = (acao: (c: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>): Comando => editor => {
  const { empty, from } = editor.state.selection;
  if (!empty) return void acao(editor.chain()).run();
  acao(editor.chain().selectAll()).command(({ tr, commands }) => commands.setTextSelection(tr.mapping.map(from))).run();
};
const COMANDOS: Record<Exclude<FormatoDeTrecho, 'link'>, Comando> = {
  lista: noTrechoOuEmTudo(c => c.toggleBulletList()), numerada: noTrechoOuEmTudo(c => c.toggleOrderedList()),
  subscrito: noTrechoOuEmTudo(c => c.unsetMark('superscript').toggleMark('subscript')), sobrescrito: noTrechoOuEmTudo(c => c.unsetMark('subscript').toggleMark('superscript')),
  codigo: noTrechoOuEmTudo(c => c.toggleMark('code')),
};

/** Na página livre o bloco pode estar só selecionado, sem editor na tela: um editor sem DOM faz o mesmo trabalho. */
async function executar(id: string, comando: Comando) {
  const naTela = editorDe(id);
  if (naTela) return comoPasso(() => comando(naTela));
  const { projeto } = usarDocumento.getState(), bloco = projeto && acharBloco(projeto, id)?.bloco;
  if (bloco?.tipo !== 'texto') return;
  const [{ Editor }, { EXTENSOES }] = await Promise.all([import('@tiptap/react'), import('./extensoes')]);
  const editor = new Editor({ element: null, extensions: EXTENSOES, content: paraEditor(bloco.html), parseOptions: { preserveWhitespace: true } });
  comando(editor);
  comoPasso(() => gravarHtml(id, doEditor(editor.getHTML())));
  editor.destroy();
}
export const formatarTrecho = (id: string, formato: Exclude<FormatoDeTrecho, 'link'>) => executar(id, COMANDOS[formato]);
/** `null` tira o link. Com o cursor dentro de um link, muda o link inteiro. */
export const porLink = (id: string, endereco: string | null) => executar(id, editor => {
  const dentro = editor.isActive('link'), c = editor.chain();
  const alvo = dentro ? c.extendMarkRange('link') : editor.state.selection.empty ? c.selectAll() : c;
  (endereco ? alvo.setMark('link', { href: endereco }) : alvo.unsetMark('link')).run();
  if (editorDe(id) === editor) editor.view.focus();
});
