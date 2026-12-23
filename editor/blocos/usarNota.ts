import type { BlocoCodigo, BlocoItem } from '../../nucleo/tipos';
import { usarDocumento } from '../estado/documento';
import { usarTesteAutomatico } from '../estado/problemas';
import { usarResultados } from '../estado/resultados';
import { notaDoCodigo } from './mensagens-do-r';

/** A nota do pé do bloco de código, na folha e no painel da página livre. */
export function usarNota(b: BlocoCodigo | BlocoItem, ativo: boolean): string {
  const automatico = usarTesteAutomatico(), semRodar = usarDocumento(s => s.semRodar), testando = usarResultados(s => s.testando);
  const alterado = usarResultados(s => !!s.alterados[b.id]), marcado = usarResultados(s => !!s.antigos[b.id]), r = usarResultados(s => s.porBloco[b.id]);
  // Sem nada na tela, não há resultado antigo para marcar.
  const antigo = marcado && !!r && (r.erros.length + r.avisos.length > 0 || r.status === 'tempo' || ((b.tipo === 'item' || b.mostrarResultado !== false) && r.saida.length + r.graficos.length + (r.partes?.length ?? 0) > 0));
  return notaDoCodigo(b, { alterado, testando, automatico, antigo, semTeste: !r && !semRodar, ativo });
}
