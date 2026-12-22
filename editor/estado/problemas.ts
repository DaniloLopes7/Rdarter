import { useMemo } from 'react';
import { avisosDeCorte, type AvisoDeCorte } from '../../nucleo/livre';
import type { Projeto } from '../../nucleo/tipos';
import { usarDocumento } from './documento';
import { usarMedidas } from './medidas';
import { usarConfiguracoes } from './configuracoes';
import { blocosComErro, blocosSemTesteAtual, rodaSozinho, usarResultados } from './resultados';

let ultimo: { projeto: Projeto | null; alturas: object; avisos: AvisoDeCorte[] } = { projeto: null, alturas: {}, avisos: [] };
/** Guarda a última conta: cabeçalho, estrutura e folha pedem a mesma. */
export function calcularCortes(projeto: Projeto | null, alturas: Record<string, number>): AvisoDeCorte[] {
  if (ultimo.projeto !== projeto || ultimo.alturas !== alturas) ultimo = { projeto, alturas, avisos: projeto ? avisosDeCorte(projeto, alturas) : [] };
  return ultimo.avisos;
}
/** Blocos livres que não cabem na moldura ou saem da página. */
export function usarCortes(): AvisoDeCorte[] {
  return calcularCortes(usarDocumento(s => s.projeto), usarMedidas(s => s.alturas));
}
/** Ids dos blocos com erro ou tempo esgotado, na ordem do documento. */
export function usarErros(): string[] {
  const projeto = usarDocumento(s => s.projeto), porBloco = usarResultados(s => s.porBloco), alterados = usarResultados(s => s.alterados);
  return useMemo(() => blocosComErro(projeto, { porBloco, alterados }), [projeto, porBloco, alterados]);
}
/** O R vai rodar sozinho? Se vai, o resultado antigo dura um instante e não precisa de marca. */
export function usarTesteAutomatico(): boolean {
  const automatico = usarConfiguracoes(s => s.execucao.testarEnquantoEscrevo), situacao = usarResultados(s => s.situacao), semRodar = usarDocumento(s => s.semRodar);
  return rodaSozinho(automatico, situacao, semRodar);
}
/** Ids dos blocos que esperam um clique em Testar. O projeto aberto sem rodar tem o próprio aviso. */
export function usarSemTeste(): string[] {
  const projeto = usarDocumento(s => s.semRodar ? null : s.projeto), porBloco = usarResultados(s => s.porBloco), alterados = usarResultados(s => s.alterados), antigos = usarResultados(s => s.antigos), automatico = usarTesteAutomatico();
  return useMemo(() => automatico ? [] : blocosSemTesteAtual(projeto, { porBloco, alterados, antigos }), [automatico, projeto, porBloco, alterados, antigos]);
}
