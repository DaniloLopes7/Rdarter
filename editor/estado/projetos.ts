import { create } from 'zustand';
import type { ProjetoAberto, ResumoDeProjeto } from '../../nucleo/contrato';
import { MODELOS } from '../../nucleo/modelos';
import { pedir, ponte } from '../ponte';
import { abandonarGravacao, gravarAgora, porProjetoAberto, usarDocumento } from './documento';
import { avisar, avisarSozinho } from './interface';
import { receberAberto } from './navegacao';

export interface EstadoDosProjetos {
  /** Da última edição para a mais antiga. `null` antes da primeira leitura. */
  lista: readonly ResumoDeProjeto[] | null;
  falha: string | null;
}
export const usarProjetos = create<EstadoDosProjetos>()(() => ({ lista: null, falha: null }));
const { getState: ler, setState: por } = usarProjetos;

/** Fora da lista, mas ainda no disco até o prazo do Desfazer passar. */
const saindo = new Set<string>();
let leitura = 0;

export async function carregarProjetos() {
  const minha = ++leitura;
  // A situação e a pasta do projeto aberto vêm do disco.
  await gravarAgora();
  const r = await pedir(ponte().projeto.listar());
  if (minha !== leitura) return;
  if (!r.ok) return por({ falha: r.mensagem });
  por({ falha: null, lista: r.valor.filter(p => !saindo.has(p.pasta)).sort((a, b) => Date.parse(b.editadoEm) - Date.parse(a.editadoEm)) });
}

const inserir = (p: ResumoDeProjeto, lugar: number) => { leitura++; por(s => { const l = (s.lista ?? []).filter(x => x.pasta !== p.pasta); return { lista: [...l.slice(0, lugar), p, ...l.slice(lugar)] }; }); };
const tirar = (pasta: string) => { leitura++; por(s => ({ lista: (s.lista ?? []).filter(x => x.pasta !== pasta) })); };

export async function duplicarProjeto(pasta: string) {
  // A cópia sai do disco: grava antes o que está na memória.
  if (usarDocumento.getState().pasta === pasta) {
    if (!await gravarAgora()) return;
    pasta = usarDocumento.getState().pasta ?? pasta;
  }
  const r = await pedir(ponte().projeto.duplicar(pasta));
  if (!r.ok) return avisarSozinho(r.mensagem, 'Fechar');
  const lugar = (ler().lista ?? []).findIndex(p => p.pasta === pasta);
  inserir(r.valor, lugar + 1);
  avisarSozinho('Cópia criada', 'Fechar');
}

/** Abre sem perguntar e sem trocar de tela. Projeto desconhecido abre sem rodar. */
async function abrirQuieto(pasta: string): Promise<ProjetoAberto | null> {
  let r = await pedir(ponte().projeto.abrir(pasta));
  if (r.ok && r.valor.situacao === 'precisa-confirmar') r = await pedir(ponte().projeto.abrirArquivo(r.valor.arquivo, 'sem-rodar'));
  return r.ok && r.valor.situacao === 'aberto' ? r.valor.aberto : null;
}
/** Se o aberto saiu, o primeiro da lista toma o lugar. Sem nenhum, cria um em branco e o devolve. */
async function abrirOutro(): Promise<ProjetoAberto | null> {
  for (const p of ler().lista ?? []) {
    const aberto = await abrirQuieto(p.pasta);
    if (aberto) { receberAberto(aberto); return null; }
  }
  const r = await pedir(ponte().projeto.criar(MODELOS[0]!.criar()));
  if (!r.ok) { porProjetoAberto(null); return null; }
  receberAberto(r.valor);
  await carregarProjetos();
  return r.valor;
}

/** Tira da lista na hora. A pasta só vai para a lixeira quando o prazo do Desfazer passa. */
export async function excluirProjeto(pasta: string) {
  const eraAberto = usarDocumento.getState().pasta === pasta;
  if (eraAberto && !await gravarAgora()) return;
  if (eraAberto) pasta = usarDocumento.getState().pasta ?? pasta;
  const lugar = (ler().lista ?? []).findIndex(p => p.pasta === pasta), resumo = ler().lista?.[lugar];
  if (!resumo || saindo.has(pasta)) return;
  saindo.add(pasta);
  tirar(pasta);
  let trocando: Promise<ProjetoAberto | null> = Promise.resolve(null), substituto: string | null = null;
  const devolver = async () => {
    const provisorio = await trocando;
    saindo.delete(pasta);
    inserir(resumo, lugar);
    if (!eraAberto) return;
    const { pasta: agora, projeto } = usarDocumento.getState();
    // Enquanto isso a pessoa pode ter aberto outro projeto: só volta se ela ficou onde a exclusão a deixou.
    if (agora !== null && agora !== substituto) return;
    const aberto = await abrirQuieto(pasta);
    if (!aberto) return;
    // O documento em branco existia só porque a lista ficou vazia.
    const intocado = provisorio && projeto && JSON.stringify(projeto) === JSON.stringify(provisorio.projeto);
    if (intocado) abandonarGravacao(); else if (!await gravarAgora()) return;
    receberAberto(aberto);
    if (intocado && (await pedir(ponte().projeto.excluir(provisorio.pasta))).ok) tirar(provisorio.pasta);
  };
  avisar(`“${resumo.titulo || 'Sem título'}” excluído`, 'Desfazer', () => void devolver(), async () => {
    await trocando;
    const r = await pedir(ponte().projeto.excluir(pasta));
    if (!r.ok) { await devolver(); return avisarSozinho(r.mensagem, 'Fechar'); }
    saindo.delete(pasta);
  });
  if (eraAberto) await (trocando = abrirOutro().then(criado => { substituto = usarDocumento.getState().pasta; return criado; }));
}
