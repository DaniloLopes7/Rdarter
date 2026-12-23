import { create } from 'zustand';
import type { TemaDoApp } from '../../nucleo/tipos';
import { mudarConfiguracoes, usarConfiguracoes } from './configuracoes';

/** O tema que está na tela, já com a escolha do sistema resolvida. */
export const usarTema = create<{ escuro: boolean }>()(() => ({ escuro: false }));

export const temaEscolhido = (): TemaDoApp => usarConfiguracoes.getState().tema ?? 'sistema';
export const mudarTema = (tema: TemaDoApp) => void mudarConfiguracoes(c => ({ ...c, tema }));
export const alternarTema = () => mudarTema(usarTema.getState().escuro ? 'claro' : 'escuro');

/** O papel não muda: só a interface em volta dele. Ver tema.css. */
export function ligarTema(): () => void {
  const sistema = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const aplicar = () => {
    const tema = temaEscolhido(), escuro = tema === 'escuro' || (tema === 'sistema' && !!sistema?.matches);
    document.documentElement.dataset['tema'] = escuro ? 'escuro' : 'claro';
    if (usarTema.getState().escuro !== escuro) usarTema.setState({ escuro });
  };
  aplicar();
  sistema?.addEventListener('change', aplicar);
  const parar = usarConfiguracoes.subscribe((c, antes) => { if (c.tema !== antes.tema) aplicar(); });
  return () => { parar(); sistema?.removeEventListener('change', aplicar); };
}
