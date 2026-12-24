import { create } from 'zustand';
import { acharBloco } from '../../nucleo/blocos';
import type { ProjetoAberto } from '../../nucleo/contrato';
import type { Projeto } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { avancar, comPasso, criarJuncao, historicoVazio, voltar, type Historico } from './historico';
import { avisar, avisarSozinho, dispensarAviso, perguntar, selecionar, usarInterface } from './interface';

export interface EstadoDoDocumento extends Historico<Projeto> {
  /** Cresce a cada projeto aberto: separa a resposta do projeto atual da de um anterior. */
  sessao: number;
  pasta: string | null;
  /** Da última leitura ou gravação. */
  marca: string;
  projeto: Projeto | null;
  /** Projeto desconhecido aberto sem permissão para rodar R. */
  semRodar: boolean;
  gravacao: 'salvo' | 'salvando' | 'falhou';
  /** Um bloco está sendo arrastado ou redimensionado. */
  arrastando: boolean;
  /** O que causou a última mudança. O teste automático espera a digitação e corre no resto. */
  origem: 'abrir' | 'mudar' | 'arrastar' | 'historico';
}

export const usarDocumento = create<EstadoDoDocumento>()(() => ({
  sessao: 0, pasta: null, marca: '', projeto: null, semRodar: false, gravacao: 'salvo', arrastando: false, origem: 'abrir', ...historicoVazio,
}));
const { getState: ler, setState: por } = usarDocumento;

const juncao = criarJuncao();
const usados = new Set<string>();
/** `antes`: o documento já anotado. As páginas que continuam iguais não trazem id novo. */
function anotarIds(p: Projeto, antes?: Projeto) {
  const vistas = new Set(antes?.secoes);
  for (const s of p.secoes) if (!vistas.has(s)) { usados.add(s.id); for (const b of s.blocos) usados.add(b.id); }
}
/** Todo id que já existiu nesta sessão. O nome do chunk nunca é reaproveitado, nem depois de excluir. */
export const idsUsados = (): ReadonlySet<string> => usados;

const mesmo = (a: Projeto, b: Projeto) => a === b || (a.secoes === b.secoes && a.pagina === b.pagina && a.titulo === b.titulo && a.fontes === b.fontes);

/** Bloco que saiu do documento sai também da seleção. */
function podarSelecao(p: Projeto) {
  const { selecao } = usarInterface.getState(), ficam = selecao.length ? selecao.filter(id => acharBloco(p, id)) : selecao;
  if (ficam.length < selecao.length) selecionar(ficam);
}

/** Única porta de mudança do documento. Dê a mesma `etiqueta` a mudanças contínuas do mesmo campo, como `b3:texto`. */
export function mudarDocumento(f: (p: Projeto) => Projeto, etiqueta?: string) {
  if (ler().arrastando) terminarArraste();
  const s = ler();
  if (!s.projeto) return;
  const projeto = f(s.projeto);
  if (mesmo(projeto, s.projeto)) return;
  const historico = juncao.junta(etiqueta) ? { passado: s.passado, futuro: [] } : comPasso(s, s.projeto);
  anotarIds(projeto, s.projeto);
  por({ projeto, ...historico, origem: 'mudar', gravacao: 'salvando' });
  podarSelecao(projeto);
  agendarGravacao();
}

// ----- Arraste: do primeiro movimento ao soltar, um passo só -----
let antesDoArraste: { projeto: Projeto; historico: Historico<Projeto> } | null = null;

/** Mostra o documento durante o arraste. `f` recebe sempre o documento de antes, e não o do movimento anterior. */
export function arrastarDocumento(f: (origem: Projeto) => Projeto) {
  const s = ler();
  if (!s.projeto) return;
  const primeiro = !antesDoArraste;
  antesDoArraste ??= { projeto: s.projeto, historico: { passado: s.passado, futuro: s.futuro } };
  const projeto = f(antesDoArraste.projeto);
  por({ projeto, origem: 'arrastar', arrastando: true, gravacao: 'salvando', ...(primeiro ? comPasso(s, s.projeto) : {}) });
}
export function terminarArraste() {
  if (!antesDoArraste) return;
  const { projeto: antes, historico } = antesDoArraste, { projeto } = ler();
  antesDoArraste = null;
  juncao.encerrar();
  if (projeto && mesmo(projeto, antes)) return por({ projeto: antes, ...historico, gravacao: situacaoDaGravacao(), arrastando: false });
  if (projeto) anotarIds(projeto);
  por({ arrastando: false });
  agendarGravacao();
}
/** Tudo volta ao lugar, e o histórico não ganha passo. */
export function cancelarArraste() {
  if (!antesDoArraste) return;
  const { projeto, historico } = antesDoArraste;
  antesDoArraste = null;
  por({ projeto, ...historico, gravacao: situacaoDaGravacao(), arrastando: false });
}

function viajar(mover: typeof voltar) {
  cancelarArraste();
  const s = ler(), r = s.projeto && mover<Projeto>(s, s.projeto);
  if (!r) return;
  juncao.encerrar();
  por({ projeto: r.valor, ...r.historico, origem: 'historico', gravacao: 'salvando' });
  podarSelecao(r.valor);
  agendarGravacao();
}
export const desfazer = () => viajar(voltar);
export const refazer = () => viajar(avancar);
// O aviso com Desfazer fala da última mudança. Depois de outra, ou do Ctrl+Z, o botão desfaria a mudança errada.
usarDocumento.subscribe((s, antes) => {
  if (s.projeto !== antes.projeto && usarInterface.getState().aviso?.aoClicar === desfazer) void dispensarAviso();
});

// ----- Gravação -----
const ESPERA_DA_GRAVACAO = 900;
let relogio: ReturnType<typeof setTimeout> | undefined, pendente = false, emCurso: Promise<boolean> | null = null, ultimaFalhou = false;

/** Sem contar o arraste. A gravação pode ter terminado durante ele: o valor de antes não serve. */
const situacaoDaGravacao = (): EstadoDoDocumento['gravacao'] => emCurso ? 'salvando' : ultimaFalhou ? 'falhou' : pendente ? 'salvando' : 'salvo';
function falhou() {
  pendente = true; ultimaFalhou = true;
  por({ gravacao: 'falhou' });
}

function agendarGravacao() {
  pendente = true; ultimaFalhou = false;
  clearTimeout(relogio);
  relogio = setTimeout(() => void gravarAgora(), ESPERA_DA_GRAVACAO);
}

/** Grava já o que falta. Devolve falso se o documento em memória não chegou ao disco. */
export async function gravarAgora(): Promise<boolean> {
  clearTimeout(relogio);
  if (emCurso) { if (!await emCurso) return false; return gravarAgora(); }
  if (!pendente) return true;
  pendente = false; ultimaFalhou = false;
  emCurso = gravar(false);
  try { return await emCurso; } finally { emCurso = null; }
}

async function gravar(forcar: boolean): Promise<boolean> {
  const { sessao, pasta, projeto, marca } = ler();
  if (!pasta || !projeto) return true;
  // No meio de um arraste, vale o documento de antes: o movimento ainda pode ser cancelado.
  const r = await pedir(ponte().projeto.salvar(pasta, antesDoArraste?.projeto ?? projeto, marca, forcar));
  if (ler().sessao !== sessao) return true;
  if (r.ok) {
    por(s => ({ marca: r.valor.marca, pasta: r.valor.pasta, gravacao: pendente || s.arrastando ? 'salvando' : 'salvo' }));
    return true;
  }
  if (r.codigo === 'conflito') return resolverConflito(pasta);
  falhou();
  avisarSozinho(r.mensagem, 'Tentar de novo', () => void gravarAgora(), { vale: () => ler().sessao === sessao && ler().gravacao === 'falhou' });
  return false;
}

function resolverConflito(pasta: string): Promise<boolean> {
  return new Promise(pronto => perguntar({
    titulo: 'Qual versão manter?', texto: 'Este projeto mudou no disco enquanto estava aberto aqui, talvez por outro programa.',
    nao: 'Usar a do disco', sim: 'Manter a desta janela',
    aoConfirmar: () => void gravar(true).then(pronto),
    aoCancelar: fechou => void (async () => {
      if (fechou) {
        falhou();
        avisar('O projeto ainda não foi salvo', 'Tentar de novo', () => void gravarAgora());
        return pronto(false);
      }
      const r = await pedir(ponte().projeto.abrir(pasta));
      if (r.ok && r.valor.situacao === 'aberto') { pendente = false; aoReabrir(r.valor.aberto); return pronto(true); }
      falhou();
      avisar(r.ok ? 'Não foi possível ler a versão do disco' : r.mensagem, 'Fechar');
      pronto(false);
    })(),
  }));
}
let aoReabrir: (aberto: ProjetoAberto) => void = porProjetoAberto;
/** A navegação registra aqui a abertura completa, com seleção e resultados. */
export const definirReabertura = (f: (aberto: ProjetoAberto) => void) => { aoReabrir = f; };

/** Troca o projeto da memória. Use `abrirProjeto`, de navegacao.ts, que grava o anterior antes. */
export function porProjetoAberto(aberto: ProjetoAberto | null) {
  clearTimeout(relogio);
  pendente = false; ultimaFalhou = false; antesDoArraste = null;
  juncao.encerrar();
  usados.clear();
  if (aberto) anotarIds(aberto.projeto);
  por(s => ({
    sessao: s.sessao + 1, pasta: aberto?.pasta ?? null, marca: aberto?.marca ?? '', projeto: aberto?.projeto ?? null, semRodar: aberto?.semRodar ?? false,
    gravacao: 'salvo', arrastando: false, origem: 'abrir', ...historicoVazio,
  }));
}
/** Outro programa gravou o projeto, e aqui não havia nada por gravar. É um passo do histórico: desfazer traz de volta o que estava na tela. */
export function receberDeFora({ projeto, marca }: Pick<ProjetoAberto, 'projeto' | 'marca'>) {
  const s = ler();
  if (!s.projeto) return;
  juncao.encerrar();
  anotarIds(projeto);
  por({ projeto, marca, ...comPasso(s, s.projeto), origem: 'historico', gravacao: 'salvo' });
  podarSelecao(projeto);
}
/** Larga as mudanças que não foram gravadas, depois que a pessoa confirmou. */
export function abandonarGravacao() { clearTimeout(relogio); pendente = false; ultimaFalhou = false; }
