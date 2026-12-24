import type { Bloco } from '../../nucleo/tipos';
import { usarInterface } from '../estado/interface';

/** A pessoa está mexendo em um destes blocos, ou na página `secao`: continua montado mesmo longe da parte visível, e levar a tela até ele funciona. */
export const usarPresa = (blocos: readonly Bloco[], secao?: string): boolean => usarInterface(s =>
  (secao !== undefined && (s.secaoEmUso === secao || (s.menu?.tipo === 'bloco' && s.menu.id === secao)))
  || s.selecao.some(id => blocos.some(b => b.id === id)));
