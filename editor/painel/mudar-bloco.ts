import type { MouseEvent } from 'react';
import { aplicarEstilo } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Estilo } from '../../nucleo/tipos';
import { mudarDocumento } from '../estado/documento';

/** `campo` junta as mudanças seguidas do mesmo controle em um passo do desfazer. */
export const mudarBloco = (id: string, mudanca: object, campo?: string) => mudarDocumento(p => trocarBloco(p, id, b => ({ ...b, ...mudanca } as Bloco)), campo && `${id}:${campo}`);
export const mudarEstilo = (id: string, mudanca: Partial<Estilo>, campo?: string) => mudarDocumento(p => trocarBloco(p, id, b => aplicarEstilo(b, mudanca)), campo && `${id}:${campo}`);

/** O botão não toma o foco do texto: o trecho continua marcado e a digitação segue de onde estava. */
export const manterFoco = (e: MouseEvent) => { if ((e.target as Element).closest('button')) e.preventDefault(); };
