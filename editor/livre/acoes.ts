import { acharBloco, novoId, soLivre, todosOsBlocos } from '../../nucleo/blocos';
import { agrupar, areaLivre, arredondar, desagrupar, mudarCamada, trazerParaDentro as trazer, type Caixa } from '../../nucleo/livre';
import { inserirBloco, levarParaFluxo, trocarBloco } from '../../nucleo/secoes';
import type { Bloco, Moldura, Projeto, Secao } from '../../nucleo/tipos';
import { adicionarPagina, excluirBlocos, idNovo, secaoAlvo } from '../estado/acoes';
import { desfazer, idsUsados, mudarDocumento, usarDocumento } from '../estado/documento';
import { avisar, editar, selecionar, usarInterface } from '../estado/interface';
import { medidasDosLivres, usarMedidas } from '../estado/medidas';
import { rolarAte } from '../estado/navegacao';
import { alturaNatural, escalaQueCabe } from './medir';

const projetoAtual = () => usarDocumento.getState().projeto;
const secaoDe = (id: string | undefined) => { const p = projetoAtual(); return (id && p && acharBloco(p, id)?.secao) || null; };

/** Página livre em que os atalhos valem: a da seleção ou a última clicada. */
export function folhaEmUso(): Secao | null {
  const { selecao, secaoEmUso } = usarInterface.getState();
  const s = secaoDe(selecao[0]) ?? projetoAtual()?.secoes.find(x => x.id === secaoEmUso);
  return s?.modo === 'livre' ? s : null;
}
/** O bloco e os do mesmo grupo. */
export const companheiros = (b: Bloco, blocos: readonly Bloco[]) => b.grupo ? blocos.filter(q => q.grupo === b.grupo).map(q => q.id) : [b.id];
export const soltos = (ids: readonly string[], blocos: readonly Bloco[]) => blocos.filter(b => !b.travado && ids.includes(b.id)).map(b => b.id);

export function uniao(caixas: readonly Caixa[]): Caixa {
  const x = Math.min(...caixas.map(c => c.x)), y = Math.min(...caixas.map(c => c.y));
  return { x, y, largura: Math.max(...caixas.map(c => c.x + c.largura)) - x, altura: Math.max(...caixas.map(c => c.y + c.altura)) - y };
}

/** Devolve o mesmo projeto quando nada muda, para o histórico não ganhar um passo vazio. */
export function deslocar(p: Projeto, ids: readonly string[], dx: number, dy: number): Projeto {
  let mudou = false;
  const secoes = p.secoes.map(s => {
    if (s.modo !== 'livre' || !s.blocos.some(b => ids.includes(b.id))) return s;
    let aqui = false;
    const blocos = s.blocos.map(b => {
      if (!b.moldura || !ids.includes(b.id)) return b;
      const x = arredondar(b.moldura.x + dx), y = arredondar(b.moldura.y + dy);
      if (x === b.moldura.x && y === b.moldura.y) return b;
      aqui = mudou = true;
      return { ...b, moldura: { ...b.moldura, x, y } };
    });
    return aqui ? { ...s, blocos } : s;
  });
  return mudou ? { ...p, secoes } : p;
}
export const mudarMoldura = (p: Projeto, id: string, mudanca: Partial<Moldura>): Projeto => {
  const m = acharBloco(p, id)?.bloco.moldura;
  if (!m || (Object.keys(mudanca) as (keyof Moldura)[]).every(k => m[k] === mudanca[k])) return p;
  return trocarBloco(p, id, b => ({ ...b, moldura: { ...m, ...mudanca } }));
};

export function mover(ids: readonly string[], dx: number, dy: number, etiqueta?: string) {
  const s = secaoDe(ids[0]);
  if (!s) return;
  const livres = soltos(ids, s.blocos);
  if (!livres.length) return avisarTravado(ids);
  mudarDocumento(p => deslocar(p, livres, dx, dy), etiqueta && `${livres.join()}:${etiqueta}`);
}
export function avisarTravado(ids: readonly string[]) {
  avisar(ids.length === 1 ? 'Este bloco está travado' : 'Estes blocos estão travados', 'Destravar', () => travar(ids, false));
}
export const travar = (ids: readonly string[], sim: boolean) => mudarDocumento(p => ids.reduce((q, id) => trocarBloco(q, id, ({ travado: _, ...b }) => sim ? { ...b, travado: true } : b), p));
export const paraCamada = (ids: readonly string[], para: 'frente' | 'tras') => mudarDocumento(p => mudarCamada(p, [...ids], para));

/** Os grupos não entram em `idsUsados`: sem somar os do documento, dois grupos novos ficariam com o mesmo nome. */
const idDeGrupo = (p: Projeto, mais: readonly string[] = []) => novoId(p, [...idsUsados(), ...mais, ...todosOsBlocos(p).flatMap(b => b.grupo ?? [])]);
export const agruparBlocos = (ids: readonly string[]) => { if (ids.length > 1) mudarDocumento(p => agrupar(p, [...ids], idDeGrupo(p))); };
export const desagruparBlocos = (ids: readonly string[]) => mudarDocumento(p => desagrupar(p, [...ids]));
export const estaoAgrupados = (blocos: readonly Bloco[]) => !!blocos[0]?.grupo && blocos.every(b => b.grupo === blocos[0]!.grupo);

/** Cópias com ids e grupos novos, na frente do que já há na página e na mesma ordem entre si. */
export function clonar(p: Projeto, blocos: readonly Bloco[], destino: Secao, passo: number): Bloco[] {
  const ids: string[] = [], grupos = new Map<string, string>();
  const topo = Math.max(0, ...destino.blocos.map(b => b.camada ?? 0)), ordem = [...blocos].sort((a, b) => (a.camada ?? 0) - (b.camada ?? 0));
  return blocos.map(b => {
    const id = novoId(p, [...idsUsados(), ...ids]), copia: Bloco = { ...structuredClone(b), id };
    ids.push(id);
    if (b.grupo) {
      if (!grupos.has(b.grupo)) grupos.set(b.grupo, idDeGrupo(p, [...grupos.values()]));
      copia.grupo = grupos.get(b.grupo)!;
    }
    if (copia.moldura) {
      copia.moldura.x = arredondar(copia.moldura.x + passo);
      copia.moldura.y = arredondar(copia.moldura.y + passo);
      copia.camada = topo + 1 + ordem.indexOf(b);
    }
    return copia;
  });
}

// ----- Copiar, recortar e colar -----
let guardado: { sessao: number; blocos: Bloco[]; colagens: number } | null = null;
export function copiar(ids: readonly string[]) {
  const s = secaoDe(ids[0]);
  if (s) guardado = { sessao: usarDocumento.getState().sessao, blocos: s.blocos.filter(b => ids.includes(b.id)), colagens: 0 };
}
export function recortar(ids: readonly string[]) { copiar(ids); excluir(ids); }
/** Os blocos copiados valem para o documento em que foram copiados: as imagens moram na pasta dele. */
export const temGuardado = () => !!guardado && guardado.sessao === usarDocumento.getState().sessao;
export function colar(): boolean {
  const p = projetoAtual();
  if (!p || !guardado || !temGuardado()) return false;
  const destino = secaoAlvo(p), { blocos } = guardado, livre = destino.modo === 'livre';
  const lista = livre ? blocos : blocos.filter(b => !soLivre(b.tipo));
  if (!lista.length) { avisar('Formas só existem em páginas livres', 'Criar página livre', () => adicionarPagina('livre')); return true; }
  // Na mesma página, cada colagem fica 5 mm adiante da anterior.
  const mesma = destino.blocos.some(b => blocos.some(q => q.id === b.id)) || guardado.colagens > 0;
  if (livre && mesma) guardado.colagens++;
  const copias = clonar(p, lista, destino, livre ? guardado.colagens * 5 : 0);
  const perto = livre ? -1 : destino.blocos.findIndex(b => b.id === usarInterface.getState().selecao[0]), indice = perto < 0 ? destino.blocos.length : perto + 1;
  mudarDocumento(q => copias.reduce((r, b, i) => inserirBloco(r, b, { secao: destino.id, indice: indice + i }), q));
  selecionar(livre ? copias.map(b => b.id) : [copias[0]!.id], destino.id);
  rolarAte(`bloco-${copias[0]!.id}`);
  return true;
}

export function excluir(ids: readonly string[]) {
  const s = secaoDe(ids[0]);
  excluirBlocos(ids);
  if (s) focarFolha(s.id);
}
/** Depois de excluir ou sair da edição, o teclado continua valendo na folha. */
export const focarFolha = (secao: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-folha="${CSS.escape(secao)}"]`)?.focus({ preventScroll: true }));
export function selecionarTudo(s: Secao) { selecionar(soltos(s.blocos.map(b => b.id), s.blocos), s.id); }

// ----- Editar -----
/** Texto e tabela são editados na folha. Os outros têm o campo no painel. */
export function editarBloco(b: Bloco) {
  if (b.travado) return avisarTravado([b.id]);
  selecionar([b.id]);
  if (b.tipo === 'texto' || b.tipo === 'tabela') editar(b.id);
  else if (!soLivre(b.tipo)) focarQuandoExistir(() => {
    const painel = document.querySelector('.rd-corpo--painel');
    return painel?.querySelector<HTMLElement>('#editar-aqui, [data-editar-aqui]') ?? painel?.querySelector<HTMLElement>(b.tipo === 'codigo' ? '.cm-content' : b.tipo === 'imagem' ? 'input[type=file]' : '.rd-campo input');
  });
}
/** O editor pode ainda estar carregando. */
export function focarQuandoExistir(achar: () => HTMLElement | null | undefined, vezes = 25) {
  const el = achar();
  if (!el) { if (vezes) setTimeout(() => focarQuandoExistir(achar, vezes - 1), 40); return; }
  el.focus();
  if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text')) el.setSelectionRange(el.value.length, el.value.length);
  else if (el.isContentEditable) { const s = getSelection(); s?.selectAllChildren(el); s?.collapseToEnd(); }
}

// ----- Quando não cabe -----
export function aumentarMoldura(id: string) {
  mudarDocumento(p => {
    const alvo = acharBloco(p, id), m = alvo?.bloco.moldura;
    if (!alvo || !m) return p;
    const altura = arredondar((usarMedidas.getState().alturas[id] ?? alturaNatural(alvo.bloco, p)) + 0.2);
    return mudarMoldura(p, id, { altura, y: arredondar(Math.max(0, Math.min(m.y, areaLivre(p.pagina, alvo.secao).altura - altura))) });
  });
}
export function reduzirConteudo(id: string) {
  const p = projetoAtual(), b = p && acharBloco(p, id)?.bloco;
  if (!b) return;
  const escala = escalaQueCabe(b, p);
  if (escala === null) return avisar('Nem com metade do tamanho o conteúdo cabe', 'Aumentar a moldura', () => aumentarMoldura(id));
  mudarDocumento(q => trocarBloco(q, id, x => ({ ...x, escala })));
}
export const voltarA100 = (id: string) => mudarDocumento(p => trocarBloco(p, id, ({ escala: _, ...b }) => b));
export const trazerParaDentro = (id: string) => mudarDocumento(p => trazer(p, id, medidasDosLivres(p)));
export function levarParaPaginaEmFluxo(id: string) {
  const p = projetoAtual();
  if (!p) return;
  mudarDocumento(q => levarParaFluxo(q, id, idNovo(q)));
  const depois = projetoAtual(), onde = depois && acharBloco(depois, id);
  if (!onde || onde.secao.modo !== 'fluxo') return;
  selecionar([id], onde.secao.id);
  rolarAte(`bloco-${id}`);
  avisar(`Bloco levado para a página ${onde.indiceDaSecao + 1}, em fluxo`, 'Desfazer', desfazer);
}
