import { useMemo } from 'react';
import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { usarConfiguracoes } from '../estado/configuracoes';
import { usarDocumento } from '../estado/documento';
import { usarErros } from '../estado/problemas';
import { usarProjetos } from '../estado/projetos';
import { usarResultados } from '../estado/resultados';
import { recentesDe, resumoDoAberto } from './resumo';

/** O projeto aberto, como está no editor agora. */
export function usarAberto(): ResumoDeProjeto | null {
  const doDisco = usarProjetos(s => s.lista), pasta = usarDocumento(s => s.pasta), projeto = usarDocumento(s => s.projeto), porBloco = usarResultados(s => s.porBloco), alterados = usarResultados(s => s.alterados), erros = usarErros().length;
  return useMemo(() => pasta && projeto ? resumoDoAberto(pasta, projeto, { porBloco, alterados }, erros, doDisco?.find(p => p.pasta === pasta)) : null, [pasta, projeto, porBloco, alterados, erros, doDisco]);
}
/** Do último aberto para o mais antigo. */
export function usarRecentes(): readonly ResumoDeProjeto[] {
  const lista = usarProjetos(s => s.lista), pastas = usarConfiguracoes(s => s.recentes), aberto = usarAberto();
  return useMemo(() => recentesDe(pastas, lista ?? [], aberto), [pastas, lista, aberto]);
}
