import { acharBloco } from '../nucleo/blocos';
import { duplicarBlocos, excluirBlocos, moverUmLugar, salvarElementoEmEdicao } from './estado/acoes';
import { cancelarArraste, desfazer, gravarAgora, refazer, usarDocumento } from './estado/documento';
import { editar, fecharMenu, fecharRecentes, fecharSeletor, responder, selecionar, usarInterface } from './estado/interface';
import { gerarPdf, testarTudo } from './estado/navegacao';
import { fecharPdf } from './estado/pdf';
import { desfazerRascunho, refazerRascunho } from './estado/rascunho';

type Tratador = (e: KeyboardEvent, digitando: boolean) => boolean;
const tratadores: Tratador[] = [];
/**
 * Registra atalhos de uma parte da tela, chamados antes dos gerais e do mais novo para o mais antigo.
 * Devolva `true` se tratou. Não são chamados com uma pergunta, a janela do PDF ou o seletor aberto, a não ser no Esc.
 */
export function registrarAtalhos(f: Tratador): () => void {
  tratadores.unshift(f);
  return () => { const i = tratadores.indexOf(f); if (i >= 0) tratadores.splice(i, 1); };
}

const digitandoEm = (alvo: EventTarget | null) => alvo instanceof HTMLElement && (alvo.isContentEditable || /^(TEXTAREA|SELECT)$/.test(alvo.tagName) || (alvo instanceof HTMLInputElement && alvo.type !== 'range'));
/** TipTap e CodeMirror ficam sem histórico próprio e marcam a caixa com este atributo: o desfazer é um só. */
const desfazDoApp = (alvo: EventTarget | null) => alvo instanceof Element && !!alvo.closest('[data-desfazer-do-app]');

function escapar(e: KeyboardEvent, digitando: boolean): boolean {
  const s = usarInterface.getState();
  if (usarDocumento.getState().arrastando) { cancelarArraste(); tratadores.some(f => f(e, digitando)); return true; }
  if (s.pergunta) responder('fechar');
  else if (s.seletor) fecharSeletor();
  else if (s.pdf) fecharPdf();
  else if (s.recentes) fecharRecentes();
  else if (s.menu) fecharMenu();
  else if (tratadores.some(f => f(e, digitando))) return true;
  else if (s.editando) editar(null);
  else if (digitando && s.tela === 'montar') (document.activeElement as HTMLElement | null)?.blur();
  else if (s.selecao.length && s.tela === 'montar') selecionar([]);
  else return false;
  return true;
}

function tratar(e: KeyboardEvent): boolean {
  if (e.isComposing) return false;
  const digitando = digitandoEm(e.target);
  if (e.key === 'Escape') return escapar(e, digitando);
  const { tela, selecao, pergunta, pdf, seletor } = usarInterface.getState(), ctrl = e.ctrlKey || e.metaKey, tecla = e.key.toLowerCase();
  const noDocumento = tela === 'montar' || tela === 'previa';
  if (ctrl && tecla === 'p') { if (noDocumento && !pergunta && !pdf) gerarPdf(); return true; }
  if (ctrl && tecla === 's') {
    if (!pergunta && !e.repeat) { if (tela === 'criar-elemento') void salvarElementoEmEdicao(); else void gravarAgora(); }
    return true;
  }
  if (pergunta || pdf) return false;
  if (ctrl && !e.altKey && (tecla === 'z' || tecla === 'y') && (!digitando || desfazDoApp(e.target))) {
    const paraFrente = tecla === 'y' || e.shiftKey;
    if (tela === 'criar-elemento') (paraFrente ? refazerRascunho : desfazerRascunho)();
    else if (noDocumento) (paraFrente ? refazer : desfazer)();
    else return false;
    return true;
  }
  if (ctrl && e.key === 'Enter' && noDocumento) { if (!e.repeat) testarTudo(); return true; }
  if (seletor || tela !== 'montar') return false;
  if (tratadores.some(f => f(e, digitando))) return true;
  const { projeto } = usarDocumento.getState(), alvo = projeto && selecao[0] ? acharBloco(projeto, selecao[0]) : null;
  if (!alvo) return false;
  if (e.altKey && !ctrl && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && alvo.secao.modo === 'fluxo') { moverUmLugar(alvo.bloco.id, e.key === 'ArrowUp' ? -1 : 1); return true; }
  if (digitando) return false;
  if (ctrl && tecla === 'd') { duplicarBlocos(selecao); return true; }
  // Quem ajusta um controle do painel e aperta Backspace quer corrigir o texto, e não perder o bloco.
  if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof Element && e.target.closest('.rd-corpo--painel'))) { excluirBlocos(selecao); return true; }
  return false;
}

export function ligarAtalhos(): () => void {
  const f = (e: KeyboardEvent) => { if (!e.defaultPrevented && tratar(e)) { e.preventDefault(); e.stopPropagation(); } };
  document.addEventListener('keydown', f);
  return () => document.removeEventListener('keydown', f);
}
