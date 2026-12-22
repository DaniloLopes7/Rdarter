import { corParaCss, gradienteAPartirDe, gradienteParaCss, lerCor, lerGradiente, type Gradiente, type Hsva } from '../../nucleo/cor';

/** O que o CSS sozinho não guarda: o matiz de um cinza, a parada escolhida e o gradiente enquanto a cor única está em uso. */
export interface EstadoDaCor {
  /** Último valor lido ou gravado. Se a origem mostrar outro, alguém mudou por fora e o estado é lido de novo. */
  valor: string;
  modo: 'cor' | 'gradiente';
  solida: Hsva;
  gradiente: Gradiente;
  /** O gradiente ainda é uma sugestão feita a partir da cor única. */
  sugerido: boolean;
  parada: number;
}
export const MAXIMO_DE_CORES = 8;

export function lerEstado(valor: string, alvo: 'fundo' | 'texto', parada = 0): EstadoDaCor {
  const g = alvo === 'fundo' ? lerGradiente(valor) : null, solida = g?.paradas[0]?.cor ?? lerCor(valor) ?? lerCor(alvo === 'fundo' ? '#ffffff' : '#17181a')!;
  return { valor, modo: g ? 'gradiente' : 'cor', solida, gradiente: g ?? gradienteAPartirDe(solida), sugerido: !g, parada: g ? Math.min(parada, g.paradas.length - 1) : 0 };
}
export const valorDe = (e: Pick<EstadoDaCor, 'modo' | 'solida' | 'gradiente'>) => e.modo === 'gradiente' ? gradienteParaCss(e.gradiente) : corParaCss(e.solida);
export const corAtual = (e: EstadoDaCor): Hsva => e.modo === 'gradiente' ? e.gradiente.paradas[e.parada]!.cor : e.solida;

export type Mudanca = (e: EstadoDaCor) => Partial<EstadoDaCor>;
export const comCor = (m: Partial<Hsva>): Mudanca => e => e.modo === 'gradiente' ? comParada(e.parada, { cor: { ...corAtual(e), ...m } })(e) : { solida: { ...e.solida, ...m } };
export const comParada = (indice: number, m: Partial<Gradiente['paradas'][number]>): Mudanca => ({ gradiente: g }) => ({ gradiente: { ...g, paradas: g.paradas.map((p, i) => i === indice ? { ...p, ...m } : p) } });
export const comGradiente = (m: Partial<Gradiente>): Mudanca => e => ({ gradiente: { ...e.gradiente, ...m } });
export const comModo = (modo: 'cor' | 'gradiente'): Mudanca => e =>
  modo === 'gradiente' && e.sugerido ? { modo, gradiente: gradienteAPartirDe(e.solida), parada: 0, sugerido: false } : { modo };
export const semParada = (indice: number): Mudanca => ({ gradiente: g }) =>
  g.paradas.length > 2 ? { gradiente: { ...g, paradas: g.paradas.filter((_, i) => i !== indice) }, parada: Math.max(0, indice - 1) } : {};

/** Posição de cada parada na ordem em que aparece na barra, a partir de 1. */
export const lugarDaParada = (g: Gradiente, indice: number) => g.paradas.map((p, i) => ({ p: p.posicao, i })).sort((a, b) => a.p - b.p || a.i - b.i).findIndex(x => x.i === indice) + 1;
/** Meio do maior espaço vazio: onde entra a cor adicionada pelo teclado. */
export function maiorEspaco(g: Gradiente): number {
  const p = g.paradas.map(x => x.posicao).sort((a, b) => a - b);
  const pontos = [0, ...p, 1];
  let melhor = 0;
  for (let i = 1; i < pontos.length; i++) if (pontos[i]! - pontos[i - 1]! > pontos[melhor + 1]! - pontos[melhor]!) melhor = i - 1;
  return (pontos[melhor]! + pontos[melhor + 1]!) / 2;
}
export const limitar = (n: number, de = 0, ate = 1) => Math.min(ate, Math.max(de, n));
