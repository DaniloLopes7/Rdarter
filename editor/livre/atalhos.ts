import { acharBloco } from '../../nucleo/blocos';
import { registrarAtalhos } from '../atalhos';
import { duplicarBlocos } from '../estado/acoes';
import { usarDocumento } from '../estado/documento';
import { editar, usarInterface } from '../estado/interface';
import { agruparBlocos, colar, copiar, desagruparBlocos, editarBloco, excluir, focarFolha, folhaEmUso, mover, paraCamada, recortar, selecionarTudo, temGuardado } from './acoes';
import { cancelarGesto } from './gestos';

const SETAS: Partial<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function tratar(e: KeyboardEvent, digitando: boolean): boolean {
  const { editando, selecao, menu } = usarInterface.getState();
  if (e.key === 'Escape') {
    if (cancelarGesto()) return true;
    const s = editando && folhaEmUso();
    if (!s) return false;
    editar(null);
    focarFolha(s.id);
    return true;
  }
  const alvo = e.target, ctrl = e.ctrlKey || e.metaKey, tecla = e.key.toLowerCase();
  // O controle deslizante usa as setas, e um trecho marcado em outra parte da janela é o que o Ctrl+C copia.
  // Em edição, com o foco em um botão do painel: Delete não pode apagar o bloco que a pessoa está escrevendo.
  if (editando && !digitando && (e.key === 'Delete' || e.key === 'Backspace')) return true;
  if (digitando || editando || (alvo instanceof HTMLInputElement && alvo.type === 'range')) return false;
  if (ctrl && !e.altKey && tecla === 'v' && temGuardado()) return colar();
  const s = folhaEmUso();
  if (!s) return false;
  if (ctrl && !e.altKey && tecla === 'a') { selecionarTudo(s); return true; }
  const ids = selecao.filter(id => s.blocos.some(b => b.id === id));
  if (!ids.length) return false;
  const seta = SETAS[e.key];
  if (seta && !ctrl) {
    if (menu) return false;
    const passo = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
    mover(ids, seta[0] * passo, seta[1] * passo, 'seta');
    return true;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') { excluir(ids); return true; }
  if (e.key === 'Enter' && !ctrl && ids.length === 1 && (!(alvo instanceof Element) || !alvo.closest('button, a, select, input'))) {
    const p = usarDocumento.getState().projeto, b = p && acharBloco(p, ids[0]!)?.bloco;
    if (b) editarBloco(b);
    return true;
  }
  if (ctrl && !e.altKey) {
    if (tecla === 'd') { duplicarBlocos(ids); return true; }
    if (tecla === 'g') { if (e.shiftKey) desagruparBlocos(ids); else agruparBlocos(ids); return true; }
    if (tecla === 'x') { recortar(ids); return true; }
    if (tecla === 'c') { if (getSelection()?.toString()) return false; copiar(ids); return true; }
    return false;
  }
  // Em teclado ABNT2 e em outros, os colchetes podem vir com AltGr: vale o caractere, e não a tecla.
  if (e.key === ']') { paraCamada(ids, 'frente'); return true; }
  if (e.key === '[') { paraCamada(ids, 'tras'); return true; }
  return false;
}

let folhas = 0, desligar: (() => void) | undefined;
/** Um tratador só, por mais páginas livres que o documento tenha. */
export function ligarAtalhosDaFolha(): () => void {
  if (!folhas++) desligar = registrarAtalhos(tratar);
  return () => { if (!--folhas) desligar?.(); };
}
