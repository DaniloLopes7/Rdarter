import type { Configuracoes, ElementoDeFuncao, PreviaDaFuncao, ResultadoDeBloco } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { acharElemento, trocarNaBiblioteca } from './biblioteca';
import { usarConfiguracoes } from './configuracoes';
import { usarExperimento, valoresDoRascunho } from './experimento';
import { usarInterface } from './interface';
import { usarRascunho } from './rascunho';

/** Um desenho com milhares de pontos deixaria a biblioteca pesada: acima disso, o cartão fica com o ícone. */
const LIMITE = 700_000;

async function embutir(endereco: string): Promise<string | null> {
  if (endereco.startsWith('data:')) return endereco.length <= LIMITE ? endereco : null;
  const figura = await (await fetch(endereco)).blob();
  if (figura.size > LIMITE) return null;
  return new Promise((ok, falhar) => { const l = new FileReader(); l.onload = () => ok(String(l.result)); l.onerror = () => falhar(l.error); l.readAsDataURL(figura); });
}
/** `null` quando não há o que mostrar. O endereço do teste some com ele: a figura vai dentro do elemento. */
export async function previaDe(r: ResultadoDeBloco): Promise<PreviaDaFuncao | null> {
  if (r.status !== 'ok') return null;
  try {
    const graficos = (await Promise.all(r.graficos.map(embutir))).filter(g => g !== null), partes = r.partes ?? [];
    return graficos.length + partes.length ? { partes, graficos } : null;
  } catch { return null; }
}
/** O último teste da tela de criação, se ele é do código que está nela. */
export async function previaDoExperimento(): Promise<PreviaDaFuncao | null> {
  const { modo, rascunho } = usarRascunho.getState(), { resultado, r } = usarExperimento.getState();
  if (modo !== 'funcao' || !resultado || r !== rascunho.r) return null;
  const previa = await previaDe(resultado);
  return usarRascunho.getState().rascunho.r === r ? previa : null;
}

const dentroDe = (pasta: string, raiz: string) => pasta === raiz || pasta.startsWith(raiz.replace(/[\\/]+$/, '') + (raiz.includes('\\') ? '\\' : '/'));
/** Desenhar roda código sem ninguém pedir: só vale para a pasta em que a pessoa confia. */
const podeRodarSozinho = ({ seguranca: s, pastas }: Configuracoes) => !s.avisarProjetoDesconhecido || s.pastasConfiaveis.some(p => dentroDe(pastas.elementos, p));

const tentados = new WeakSet<ElementoDeFuncao>();
let fila: Promise<unknown> = Promise.resolve();
/** Item sem prévia, na hora em que aparece na biblioteca. Um por vez, e só uma tentativa por código. */
export function completarPrevia(e: ElementoDeFuncao) {
  if (e.previa || e.conferir || tentados.has(e) || !podeRodarSozinho(usarConfiguracoes.getState())) return;
  tentados.add(e);
  fila = fila.then(() => desenhar(e)).catch(() => {});
}
async function desenhar(e: ElementoDeFuncao) {
  const atual = () => acharElemento(e.nome) === e;
  // A tela de criação usa a mesma sessão do R: um pedido daqui derrubaria o dela.
  if (usarInterface.getState().tela === 'criar-elemento') { tentados.delete(e); return; }
  if (!atual()) return;
  const r = await pedir(ponte().r.experimentar({ tipo: 'item', id: 'item', modelo: '', rotulo: e.rotulo, r: e.r, valores: valoresDoRascunho({ r: e.r, valores: {} }) }));
  if (!r.ok) { if (r.codigo === 'cancelado') tentados.delete(e); return; }
  const previa = await previaDe(r.valor);
  if (!previa || !atual()) return;
  const salvo = await pedir(ponte().elemento.salvar({ ...e, previa }));
  if (salvo.ok && atual()) trocarNaBiblioteca(salvo.valor);
}
