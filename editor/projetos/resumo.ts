import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { rodaR, todosOsBlocos } from '../../nucleo/blocos';
import type { Projeto } from '../../nucleo/tipos';
import type { EstadoDosResultados } from '../estado/resultados';

const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const contar = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;

/** "Editado hoje", "Editado ontem", "Editado em 14 de dezembro". O ano só aparece quando é outro. */
export function quandoEditou(iso: string, agora = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dias = Math.round((dia(agora) - dia(d)) / 86_400_000);
  if (dias <= 0) return 'Editado hoje';
  if (dias === 1) return 'Editado ontem';
  return `Editado em ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() === agora.getFullYear() ? {} : { year: 'numeric' }) })}`;
}
export const textoDasPaginas = (n: number) => contar(n, 'página', 'páginas');
export const textoDosBlocos = (n: number) => contar(n, 'bloco de R', 'blocos de R');

export function situacaoDe({ erros, blocosR, testado }: Pick<ResumoDeProjeto, 'erros' | 'blocosR' | 'testado'>): { tom: 'certo' | 'erro' | 'aviso'; texto: string } {
  if (erros) return { tom: 'erro', texto: contar(erros, 'erro', 'erros') };
  return blocosR && !testado ? { tom: 'aviso', texto: 'Não testado' } : { tom: 'certo', texto: 'Pronto' };
}

/** O projeto aberto, como está no editor agora, e não como estava na última leitura do disco. */
export function resumoDoAberto(pasta: string, projeto: Projeto, { porBloco, alterados }: Pick<EstadoDosResultados, 'porBloco' | 'alterados'>, erros: number, doDisco?: ResumoDeProjeto): ResumoDeProjeto {
  const codigos = todosOsBlocos(projeto).filter(rodaR);
  return {
    pasta, projeto, resultados: porBloco, titulo: projeto.titulo, paginas: projeto.secoes.length, blocosR: codigos.length, erros,
    testado: codigos.every(b => (b.tipo === 'codigo' && b.executar === false) || (porBloco[b.id] && !alterados[b.id])), editadoEm: doDisco?.editadoEm ?? new Date().toISOString(),
  };
}

/** `pastas` vem do último aberto para o mais antigo. O que saiu do disco não aparece. */
export const recentesDe = (pastas: readonly string[], lista: readonly ResumoDeProjeto[], aberto: ResumoDeProjeto | null): ResumoDeProjeto[] =>
  pastas.flatMap(pasta => (aberto?.pasta === pasta ? aberto : lista.find(p => p.pasta === pasta)) ?? []);

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
/** Ignora acentos e maiúsculas. */
export const filtrarPorTitulo = <T extends { titulo: string }>(lista: readonly T[], busca: string): readonly T[] => {
  const b = simples(busca);
  return b ? lista.filter(p => simples(p.titulo).includes(b)) : lista;
};
