import { create } from 'zustand';
import type { TemaDoApp } from '../../nucleo/tipos';
import { mudarConfiguracoes, usarConfiguracoes } from './configuracoes';

/** O tema que está na tela, já com a escolha do sistema resolvida. */
export const usarTema = create<{ escuro: boolean }>()(() => ({ escuro: false }));

export const temaEscolhido = (): TemaDoApp => usarConfiguracoes.getState().tema ?? 'sistema';
export const mudarTema = (tema: TemaDoApp) => void mudarConfiguracoes(c => ({ ...c, tema }));
export const alternarTema = () => mudarTema(usarTema.getState().escuro ? 'claro' : 'escuro');

const poucoMovimento = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A tela antiga se dissolve na nova. Animar a cor de cada peça deixaria umas mudarem antes das outras. */
function trocarAosPoucos(trocar: () => void) {
  if (typeof document.startViewTransition !== 'function' || poucoMovimento()) return trocar();
  const t = document.startViewTransition(trocar);
  // Outra troca no meio desta a interrompe, e as promessas dela são rejeitadas.
  for (const p of [t.ready, t.finished]) p.catch(() => {});
}

/** O papel não muda: só a interface em volta dele. Ver tema.css. */
export function ligarTema(): () => void {
  const sistema = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const aplicar = () => {
    const tema = temaEscolhido(), escuro = tema === 'escuro' || (tema === 'sistema' && !!sistema?.matches);
    const nome = escuro ? 'escuro' : 'claro', { dataset } = document.documentElement, antes = dataset['tema'];
    const trocar = () => {
      dataset['tema'] = nome;
      if (usarTema.getState().escuro !== escuro) usarTema.setState({ escuro });
    };
    if (antes && ligado && antes !== nome) trocarAosPoucos(trocar); else trocar();
  };
  let ligado = false;
  aplicar();
  ligado = true;
  sistema?.addEventListener('change', aplicar);
  const parar = usarConfiguracoes.subscribe((c, antes) => { if (c.tema !== antes.tema) aplicar(); });
  return () => { parar(); sistema?.removeEventListener('change', aplicar); };
}
