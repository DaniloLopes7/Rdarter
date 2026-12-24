import { create } from 'zustand';
import { rodaR, todosOsBlocos } from '../../nucleo/blocos';
import { MARCA_DE_PESADO, type EventoDeResultado, type SituacaoDoR } from '../../nucleo/contrato';
import { medidaDoItem } from '../../nucleo/item';
import type { Bloco, BlocoCodigo, BlocoItem, Pagina, Projeto, ResultadoDeBloco } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { usarConfiguracoes } from './configuracoes';
import { usarDocumento, type EstadoDoDocumento } from './documento';
import { avisarSozinho, conferirAviso, ultimoAviso } from './interface';

export interface EstadoDosResultados {
  porBloco: Readonly<Record<string, ResultadoDeBloco>>;
  /** Blocos com o código mudado depois do último resultado: a tela esconde a saída e o erro antigos. */
  alterados: Readonly<Record<string, true>>;
  /** Blocos com o mesmo código, mas com um resultado de antes de outra mudança que pode afetá-los. */
  antigos: Readonly<Record<string, true>>;
  testando: boolean;
  situacao: SituacaoDoR;
}
export const usarResultados = create<EstadoDosResultados>()(() => ({ porBloco: {}, alterados: {}, antigos: {}, testando: false, situacao: { estado: 'pronto' } }));
const { getState: ler, setState: por } = usarResultados;

type Rodavel = BlocoCodigo | BlocoItem;
const roda = (b: Bloco): b is Rodavel => rodaR(b) && (b.tipo === 'item' || b.executar !== false);
const rodaveis = (p: Projeto) => todosOsBlocos(p).filter(roda);

let numero = 0;
/** O teste em curso. `anulados` são os blocos cujo código mudou depois do pedido. */
let atual: { pedido: number; sessao: number; pasta: string; avisar: boolean; reagendar: boolean; vale: () => boolean; desde: number; anulados: Set<string> } | null = null;
/** Blocos que ainda não têm um resultado do código atual. O próximo teste começa no primeiro deles. */
const pendentes = new Set<string>();
/** Sem as fotografias da sessão do R não há de onde continuar: roda desde o início. */
let semFotografias = true;
let relogio: ReturnType<typeof setTimeout> | undefined;

/** Roda tudo, do início (`tudo`), ou do primeiro bloco pendente em diante. */
export async function testar({ tudo = true, comAviso = false }: { tudo?: boolean; comAviso?: boolean } = {}): Promise<void> {
  clearTimeout(relogio);
  const { projeto, pasta, sessao, semRodar } = usarDocumento.getState();
  if (!projeto || !pasta || semRodar) return;
  const lista = rodaveis(projeto);
  if (tudo) for (const b of lista) pendentes.add(b.id);
  let primeiro = lista.findIndex(b => pendentes.has(b.id));
  // Um item não muda o que os outros veem: dá para rodar só ele. A sessão do R roda o resto se ainda precisar.
  const so = !tudo && lista.every(b => b.tipo === 'item' || !pendentes.has(b.id)) ? lista.filter(b => pendentes.has(b.id)).map(b => b.id) : [];
  // Um pedido novo derruba o R no meio do anterior. O item espera a vez.
  if (so.length && atual?.sessao === sessao) { atual.reagendar = true; return; }
  const pedido = ++numero;
  const vale = () => pedido === numero && sessao === usarDocumento.getState().sessao;
  conferirAviso();
  if (primeiro < 0) {
    atual = null;
    por({ testando: false });
    if (comAviso) contarErros(ultimoAviso(), vale);
    return;
  }
  if (semFotografias) primeiro = 0;
  if (!so.length) for (const b of lista.slice(primeiro)) pendentes.add(b.id);
  const meu = { pedido, vale, reagendar: false, sessao, pasta, avisar: comAviso, desde: ultimoAviso(), anulados: new Set<string>() };
  atual = meu;
  // Vale a partir do pedido: um tempo limite no meio do teste volta a marcar.
  semFotografias = false;
  por({ testando: true });
  const r = await pedir(ponte().r.testar({ pedido: meu.pedido, pasta, projeto, ...(so.length ? { so } : primeiro ? { desde: lista[primeiro]!.id } : {}) }));
  if (r.ok) return;
  if (atual !== meu) return;
  semFotografias = true;
  terminar(meu.reagendar);
  if (comAviso || r.codigo !== 'cancelado') avisarSozinho(r.mensagem, 'Fechar', undefined, { vale: meu.vale, desde: comAviso ? meu.desde : 0 });
}

function terminar(reagendar: boolean) {
  atual = null;
  por({ testando: false });
  if (reagendar && pendentes.size) agendar(ESPERA_DA_ESTRUTURA);
}

export function receberResultado(e: EventoDeResultado) {
  if (!atual || e.pedido !== atual.pedido || atual.sessao !== usarDocumento.getState().sessao) return;
  if (e.tipo === 'bloco') {
    if (atual.anulados.has(e.id)) return;
    pendentes.delete(e.id);
    // O R recomeça depois do tempo limite, e as fotografias se perdem.
    if (e.resultado.status === 'tempo') semFotografias = true;
    const { [e.id]: _, ...alterados } = ler().alterados, { [e.id]: __, ...antigos } = ler().antigos, pasta = usarDocumento.getState().pasta;
    return por(s => ({ porBloco: { ...s.porBloco, [e.id]: pasta && atual ? trocarPasta(e.resultado, atual.pasta, pasta) : e.resultado }, alterados, antigos }));
  }
  const { avisar: comAviso, desde, anulados, vale, reagendar } = atual;
  terminar(reagendar);
  if (e.falha) { semFotografias = true; return avisarSozinho(e.falha, 'Fechar', undefined, { vale, desde: comAviso ? desde : 0 }); }
  if (comAviso && !e.cancelado && !anulados.size) contarErros(desde, vale);
}

let aoContar: (idsComErro: string[], desde: number, vale: () => boolean) => void = () => {};
/** O aviso do fim do teste tem botões que navegam: navegacao.ts registra o texto e as ações. */
export const definirAvisoDoTeste = (f: (idsComErro: string[], desde: number, vale: () => boolean) => void) => { aoContar = f; };
const contarErros = (desde: number, vale: () => boolean) => aoContar(blocosComErro(usarDocumento.getState().projeto, ler()), desde, vale);

export function blocosComErro(p: Projeto | null, { porBloco, alterados }: Pick<EstadoDosResultados, 'porBloco' | 'alterados'>): string[] {
  if (!p) return [];
  return todosOsBlocos(p).filter(b => roda(b) && !alterados[b.id] && (porBloco[b.id]?.status ?? 'ok') !== 'ok').map(b => b.id);
}

/** Resultado de um código que já mudou não vai para a Prévia. */
export const semAlterados = (porBloco: Readonly<Record<string, ResultadoDeBloco>>, alterados: Readonly<Record<string, true>>) =>
  Object.fromEntries(Object.entries(porBloco).filter(([id]) => !alterados[id]));

/** Blocos cujo resultado na tela não é o do documento atual: o código mudou, algo antes dele mudou ou ele nunca rodou. */
export function blocosSemTesteAtual(p: Projeto | null, { porBloco, alterados, antigos }: Pick<EstadoDosResultados, 'porBloco' | 'alterados' | 'antigos'>): string[] {
  return p ? rodaveis(p).filter(b => alterados[b.id] || antigos[b.id] || !porBloco[b.id]).map(b => b.id) : [];
}

/** O endereço dos gráficos leva o caminho da pasta, e a pasta muda de nome com o título. */
function trocarPasta(r: ResultadoDeBloco, de: string, para: string): ResultadoDeBloco {
  if (de === para || !r.graficos.length) return r;
  const a = encodeURIComponent(de), b = encodeURIComponent(para);
  return { ...r, graficos: r.graficos.map(g => g.replace(a, b)) };
}

/** Projeto recém-aberto: usa os resultados gravados. Só roda o que falta, e só com o teste automático ligado. */
export function porResultados(resultados: Record<string, ResultadoDeBloco>) {
  clearTimeout(relogio);
  atual = null; semFotografias = true;
  pendentes.clear();
  por({ porBloco: resultados, alterados: {}, antigos: {}, testando: false });
  const { projeto } = usarDocumento.getState();
  // O desenho pesado continua na tela até o novo chegar.
  if (projeto) for (const b of rodaveis(projeto)) if (!resultados[b.id] || resultados[b.id]!.graficos.some(g => g.endsWith(MARCA_DE_PESADO))) pendentes.add(b.id);
  if (pendentes.size) agendar(ESPERA_DA_ESTRUTURA);
}

const ESPERA_DA_ESTRUTURA = 500, ESPERA_DA_MOLDURA = 300;
/** O R roda sem a pessoa pedir? Não, com "Testar enquanto escrevo" desligado, sem o R ou em projeto aberto sem rodar. */
export const rodaSozinho = (automatico: boolean, situacao: SituacaoDoR, semRodar: boolean) => automatico && situacao.estado !== 'ausente' && !semRodar;
function agendar(ms: number) {
  clearTimeout(relogio);
  if (!rodaSozinho(usarConfiguracoes.getState().execucao.testarEnquantoEscrevo, ler().situacao, usarDocumento.getState().semRodar)) return;
  relogio = setTimeout(() => void testar({ tudo: false }), ms);
}

const medidaDe = (b: Rodavel, pagina: Pagina) => b.tipo === 'item' ? medidaDoItem(b, pagina).join('×') : b.moldura ? `${b.moldura.largura}×${b.moldura.alturaAutomatica ? '' : b.moldura.altura}` : b.largura ?? 'inteira';
const limiteDe = (b: Rodavel) => b.tipo === 'codigo' ? b.tempoLimite ?? 10 : 0;
const mesmoItem = (a: Bloco, b: Bloco) => a.tipo === 'item' && b.tipo === 'item' && a.r === b.r && JSON.stringify(a.valores) === JSON.stringify(b.valores);

const comIds = (r: Readonly<Record<string, true>>, blocos: readonly Rodavel[]) => blocos.length ? { ...r, ...Object.fromEntries(blocos.map(b => [b.id, true as const])) } : r;
/** `mudados` escondem o resultado; os outros `afetados` continuam com ele, marcado como antigo. */
function marcar(mudados: readonly Rodavel[], afetados: readonly Rodavel[]) {
  por(s => ({ alterados: comIds(s.alterados, mudados), antigos: comIds(s.antigos, afetados.filter(b => s.porBloco[b.id])) }));
}

/** Escrever em um texto não muda nada para o R. Olha só as páginas que mudaram: a conta roda a cada tecla. */
const mesmosRodaveis = (antes: Projeto, depois: Projeto) => antes.secoes.length === depois.secoes.length && depois.secoes.every((s, i) => {
  const era = antes.secoes[i]!;
  if (era === s) return true;
  const a = era.blocos.filter(roda), d = s.blocos.filter(roda);
  return a.length === d.length && d.every((b, j) => b === a[j]);
});

/** Compara os códigos antes e depois de uma mudança e decide o que refazer. */
function aoMudarProjeto(antes: Projeto, depois: Projeto, origem: EstadoDoDocumento['origem']) {
  if (antes.secoes === depois.secoes && antes.pagina === depois.pagina) return;
  if (antes.pagina === depois.pagina && mesmosRodaveis(antes, depois)) return;
  const A = rodaveis(antes), D = rodaveis(depois), eram = new Map(A.map(b => [b.id, b]));
  const codA = A.filter(b => b.tipo === 'codigo'), codD = D.filter(b => b.tipo === 'codigo');
  let i = 0;
  while (i < codA.length && i < codD.length && codA[i]!.id === codD[i]!.id && codA[i]!.r === codD[i]!.r) i++;
  const mudouCodigo = i < codA.length || i < codD.length;
  // Um item só depende dos códigos que vêm antes dele, e nada depende dele.
  const codigosAntes = (lista: readonly Rodavel[]) => { let n = 0; return new Map(lista.flatMap(b => b.tipo === 'item' ? [[b.id, n] as const] : (n++, []))); };
  const antesA = codigosAntes(A), antesD = codigosAntes(D);
  const itens = D.filter(b => { const a = eram.get(b.id); return b.tipo === 'item' && (!a || !mesmoItem(a, b) || antesA.get(b.id) !== antesD.get(b.id) || antesD.get(b.id)! > i); });
  const { porBloco } = ler(), jaVao = new Set(itens);
  const refazer = D.filter(b => {
    const a = eram.get(b.id), r = porBloco[b.id];
    if (!a || (b.tipo === 'codigo' && mudouCodigo) || jaVao.has(b)) return false;
    return ((b.tipo === 'item' || r?.graficos.length) && medidaDe(a, antes.pagina) !== medidaDe(b, depois.pagina)) || (r?.status === 'tempo' && limiteDe(a) !== limiteDe(b));
  });
  const afetados = [...codD.slice(i), ...itens, ...refazer];
  const ficam = new Set(D.map(b => b.id));
  for (const id of pendentes) if (!ficam.has(id)) pendentes.delete(id);
  if (!afetados.length) return;
  for (const b of afetados) { pendentes.add(b.id); atual?.anulados.add(b.id); }
  const mudados = codD.slice(i).filter(b => eram.has(b.id) && eram.get(b.id)!.r !== b.r);
  // A mensagem de tempo cita o limite: com outro limite, ela não vale mais. O gráfico só está com a medida antiga.
  // O item mostra o desenho antigo até o novo chegar: escondê-lo faria a página piscar a cada ajuste.
  marcar([...mudados, ...refazer.filter(b => b.tipo === 'codigo' && porBloco[b.id]?.status === 'tempo')], afetados);
  if (mudados.length && origem === 'mudar') return agendar(usarConfiguracoes.getState().execucao.esperaSegundos * 1000);
  // Desfez, refez ou mudou a ordem: sem esperar a digitação.
  agendar(mudouCodigo ? ESPERA_DA_ESTRUTURA : ESPERA_DA_MOLDURA);
}

/** Sem o R, para de esperar. Quando ele volta, roda o que ficou para trás. */
function mudarSituacao(situacao: SituacaoDoR) {
  const faltava = ler().situacao.estado === 'ausente';
  por({ situacao });
  if (situacao.estado === 'ausente') clearTimeout(relogio);
  else if (faltava && pendentes.size) agendar(ESPERA_DA_ESTRUTURA);
}

/** Liga o teste automático e os eventos do R. Devolve a função que desliga. */
export function observarExecucao(): () => void {
  let base = usarDocumento.getState();
  const parar = [
    usarDocumento.subscribe(s => {
      // Durante o arraste a base não anda: a comparação é com o documento de antes dele.
      if (s.arrastando) return;
      const antes = base;
      base = s;
      if (!s.projeto || !antes.projeto || s.sessao !== antes.sessao) return;
      if (s.pasta !== antes.pasta && s.pasta && antes.pasta) {
        const de = antes.pasta, para = s.pasta;
        por(r => ({ porBloco: Object.fromEntries(Object.entries(r.porBloco).map(([id, x]) => [id, trocarPasta(x, de, para)])) }));
      }
      if (s.projeto !== antes.projeto) aoMudarProjeto(antes.projeto, s.projeto, s.origem);
    }),
    ponte().r.aoReceberResultado(receberResultado),
    ponte().r.aoMudarSituacao(situacao => {
      if (situacao.estado === 'reiniciando' || situacao.estado === 'ausente') semFotografias = true;
      mudarSituacao(situacao);
    }),
    usarConfiguracoes.subscribe((c, antes) => {
      if (c.execucao.testarEnquantoEscrevo === antes.execucao.testarEnquantoEscrevo) return;
      if (atual) {
        clearTimeout(relogio);
        atual.reagendar = c.execucao.testarEnquantoEscrevo;
      } else if (pendentes.size) agendar(ESPERA_DA_ESTRUTURA);
    }),
  ];
  void ponte().r.situacao().then(mudarSituacao);
  return () => { clearTimeout(relogio); atual = null; for (const f of parar) f(); };
}
