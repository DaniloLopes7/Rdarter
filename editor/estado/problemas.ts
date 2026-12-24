import { avisosDeCorte, type AvisoDeCorte } from '../../nucleo/livre';
import type { Projeto } from '../../nucleo/tipos';
import { usarDocumento } from './documento';
import { usarMedidas } from './medidas';
import { usarConfiguracoes } from './configuracoes';
import { blocosComErro, blocosSemTesteAtual, rodaSozinho, usarResultados, type EstadoDosResultados } from './resultados';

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
type Testes = Pick<EstadoDosResultados, 'porBloco' | 'alterados' | 'antigos'>;
/** Uma conta para todas as partes da tela que pedem a mesma. Se os blocos são os mesmos, devolve a mesma lista, e ninguém redesenha. */
function lembrar(contar: (p: Projeto | null, t: Testes) => string[]) {
  let de: { projeto: Projeto | null } & Testes | null = null, lista: string[] = [];
  return (projeto: Projeto | null, { porBloco, alterados, antigos }: Testes): string[] => {
    if (de && de.projeto === projeto && de.porBloco === porBloco && de.alterados === alterados && de.antigos === antigos) return lista;
    const nova = contar(projeto, { porBloco, alterados, antigos });
    de = { projeto, porBloco, alterados, antigos };
    return lista = nova.length === lista.length && nova.every((id, i) => id === lista[i]) ? lista : nova;
  };
}
const comErro = lembrar(blocosComErro), semTesteAtual = lembrar(blocosSemTesteAtual);
const usarTestes = (): Testes => ({ porBloco: usarResultados(s => s.porBloco), alterados: usarResultados(s => s.alterados), antigos: usarResultados(s => s.antigos) });
/** Ids dos blocos com erro ou tempo esgotado, na ordem do documento. */
export function usarErros(): string[] {
  return comErro(usarDocumento(s => s.projeto), usarTestes());
}
/** O R vai rodar sozinho? Se vai, o resultado antigo dura um instante e não precisa de marca. */
export function usarTesteAutomatico(): boolean {
  const automatico = usarConfiguracoes(s => s.execucao.testarEnquantoEscrevo), situacao = usarResultados(s => s.situacao), semRodar = usarDocumento(s => s.semRodar);
  return rodaSozinho(automatico, situacao, semRodar);
}
/** Ids dos blocos que esperam um clique em Testar. O projeto aberto sem rodar tem o próprio aviso. */
export function usarSemTeste(): string[] {
  const projeto = usarDocumento(s => s.semRodar ? null : s.projeto), testes = usarTestes(), automatico = usarTesteAutomatico();
  return automatico ? nenhum : semTesteAtual(projeto, testes);
}
const nenhum: string[] = [];
