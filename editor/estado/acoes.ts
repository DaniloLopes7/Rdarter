import { acharBloco, novoBloco, novoId, soLivre, textoDoHtml } from '../../nucleo/blocos';
import { camposDoCodigo, elementoPreenchido, nomeDeVariavel } from '../../nucleo/codigo-com-campos';
import { blocoParaElemento, rotuloDoCampo } from '../../nucleo/elemento';
import { arredondar, dimensoes, lugarParaNovo, tamanhoInicial } from '../../nucleo/livre';
import { adicionarSecao, duplicarBloco, excluirSecao, inserirBloco, juntarComAnterior, moverBloco, paraFluxo, paraLivre, quebrarPagina, removerBlocos } from '../../nucleo/secoes';
import type { Bloco, Elemento, ModoDePagina, Projeto, Secao } from '../../nucleo/tipos';
import { medirPaginaEmFluxo } from '../livre/medir';
import { acharElemento, excluirElemento, importarElementos, lerArquivos, salvarElemento, usarBiblioteca } from './biblioteca';
import { usarConfiguracoes } from './configuracoes';
import { desfazer, idsUsados, mudarDocumento, usarDocumento } from './documento';
import { avisarFalhaDasFolhas, desenhar, sortearSemente } from './folhas';
import { avisar, perguntar, selecionar, usarInterface, type EstadoDaInterface } from './interface';
import { medidasDosLivres } from './medidas';
import { irPara, rolarAte } from './navegacao';
import { RASCUNHO_VAZIO, porRascunho, rascunhoDe, salvarRascunho } from './rascunho';

const projetoAtual = () => usarDocumento.getState().projeto;
/** Id novo, que nunca existiu nesta sessão. Serve para bloco, página e grupo. */
export function idNovo(p: Projeto): string { return novoId(p, idsUsados()); }

/** Página que recebe um bloco novo: a da seleção, a última clicada ou a última do documento. */
export function secaoAlvo(p: Projeto, { selecao, secaoEmUso }: Pick<EstadoDaInterface, 'selecao' | 'secaoEmUso'> = usarInterface.getState()): Secao {
  return (selecao[0] && acharBloco(p, selecao[0])?.secao) || p.secoes.find(s => s.id === secaoEmUso) || p.secoes.at(-1)!;
}

/** `x` e `y` são o centro do bloco, em milímetros, em página livre. */
export type Destino = { secao: string; indice: number } | { secao: string; x: number; y: number };
export type CriarBloco = (id: string) => Bloco;

/** Insere, seleciona e deixa visível. Sem destino, entra depois do bloco selecionado ou no fim da página em uso. */
export function inserir(criar: CriarBloco, destino?: Destino): string | null {
  const p = projetoAtual();
  if (!p) return null;
  const secao = destino ? p.secoes.find(s => s.id === destino.secao) : secaoAlvo(p);
  if (!secao) return null;
  const id = idNovo(p);
  let bloco = criar(id);
  if (secao.modo === 'fluxo') {
    if (soLivre(bloco.tipo)) { avisar(bloco.tipo === 'forma' ? 'Formas só existem em páginas livres' : 'Folhas só existem em páginas livres', 'Criar página livre', () => adicionarPagina('livre')); return null; }
  } else {
    const inicial = tamanhoInicial(bloco), folha = dimensoes(p.pagina);
    const prender = (centro: number, tamanho: number, total: number) => arredondar(Math.max(0, Math.min(total - tamanho, centro - tamanho / 2)));
    bloco = {
      ...bloco, camada: Math.max(0, ...secao.blocos.map(b => b.camada ?? 0)) + 1,
      moldura: destino && 'x' in destino
        ? { ...inicial, x: prender(destino.x, inicial.largura, folha.largura), y: prender(destino.y, inicial.altura, folha.altura) }
        : lugarParaNovo(secao, p.pagina, bloco, medidasDosLivres(p)),
    };
  }
  const selecionado = usarInterface.getState().selecao[0], perto = secao.blocos.findIndex(b => b.id === selecionado);
  const indice = destino && 'indice' in destino ? destino.indice : secao.modo === 'fluxo' && perto >= 0 ? perto + 1 : secao.blocos.length;
  mudarDocumento(q => inserirBloco(q, bloco, { secao: secao.id, indice }));
  selecionar([id], secao.id);
  rolarAte(`bloco-${id}`);
  return id;
}

export type ItemDaPaleta = 'titulo' | 'texto' | 'codigo' | 'tabela' | 'imagem' | 'forma' | 'folhas' | 'quebra';
export const criadorDe = (tipo: Exclude<ItemDaPaleta, 'quebra'>): CriarBloco => id => {
  const b = novoBloco(tipo, id);
  return b.tipo === 'codigo' ? { ...b, tempoLimite: usarConfiguracoes.getState().execucao.tempoLimitePadrao } : b;
};
export function inserirDaPaleta(tipo: ItemDaPaleta, destino?: Destino) {
  if (tipo === 'quebra') quebrar(destino);
  else if (tipo === 'folhas') void inserirFolhas(destino);
  else inserir(criadorDe(tipo), destino);
}

/** O desenho fica pronto antes de o bloco entrar: assim ele é um passo só do desfazer. */
async function inserirFolhas(destino?: Destino) {
  const p = projetoAtual(), secao = p && (destino ? p.secoes.find(s => s.id === destino.secao) : secaoAlvo(p)), novo = novoBloco('folhas', '');
  if (!secao || novo.tipo !== 'folhas') return;
  if (secao.modo === 'fluxo') { inserir(id => ({ ...novo, id }), destino); return; }
  const semente = sortearSemente(), { sessao } = usarDocumento.getState();
  const desenho = await desenhar({ ...novo, semente, moldura: { ...tamanhoInicial(novo) } }).catch(() => null);
  if (!desenho) return avisarFalhaDasFolhas();
  if (usarDocumento.getState().sessao === sessao) inserir(id => ({ ...novo, id, semente, desenho }), destino ?? { secao: secao.id, indice: secao.blocos.length });
}

/** A quebra termina a página ali e abre outra, em fluxo. */
export function quebrar(destino?: Destino) {
  const p = projetoAtual();
  if (!p) return;
  const secao = destino ? p.secoes.find(s => s.id === destino.secao) : secaoAlvo(p);
  if (!secao) return;
  if (secao.modo === 'livre') return avisar('A quebra só vale em página em fluxo', 'Criar página em fluxo', () => adicionarPagina('fluxo'));
  const nova = idNovo(p), indice = destino && 'indice' in destino ? destino.indice : secao.blocos.findIndex(b => b.id === usarInterface.getState().selecao[0]) + 1 || secao.blocos.length;
  mudarDocumento(q => indice > 0 ? quebrarPagina(q, secao.blocos[indice - 1]?.id ?? null, secao.id, nova) : quebrarNoComeco(q, secao.id, nova));
  selecionar([], nova);
  rolarAte(`pagina-${nova}`);
}
/** Antes do primeiro bloco: a página fica vazia e tudo passa para a nova. */
const quebrarNoComeco = (p: Projeto, secao: string, nova: string): Projeto => ({
  ...p, secoes: p.secoes.flatMap((s): Secao[] => s.id !== secao ? [s] : [{ ...s, blocos: [] }, { id: nova, modo: 'fluxo', blocos: s.blocos }]),
});

export function excluirBlocos(ids: readonly string[]) {
  if (!ids.length) return;
  mudarDocumento(p => removerBlocos(p, [...ids]));
  selecionar([]);
  avisar(ids.length === 1 ? 'Bloco excluído' : `${ids.length} blocos excluídos`, 'Desfazer', desfazer);
}
/** Copia os blocos, mantém os grupos separados dos originais e seleciona as cópias. */
export function duplicarBlocos(ids: readonly string[]) {
  const novos: string[] = [], grupos = new Map<string, string>();
  mudarDocumento(p => ids.reduce((q, id) => {
    const original = acharBloco(q, id)?.bloco;
    if (!original) return q;
    const novo = novoId(q, [...idsUsados(), ...novos, ...grupos.values()]);
    novos.push(novo);
    const r = duplicarBloco(q, id, novo);
    if (!original.grupo || ids.length === 1) return r;
    let grupo = grupos.get(original.grupo);
    if (!grupo) grupos.set(original.grupo, grupo = novoId(r, [...idsUsados(), ...novos, ...grupos.values()]));
    return { ...r, secoes: r.secoes.map(s => ({ ...s, blocos: s.blocos.map(b => b.id === novo ? { ...b, grupo } : b) })) };
  }, p));
  if (!novos.length) return;
  selecionar(novos);
  rolarAte(`bloco-${novos[0]}`);
}
/** Um lugar para cima ou para baixo, passando de uma página em fluxo para a vizinha. */
export function moverUmLugar(id: string, sentido: 1 | -1) {
  mudarDocumento(p => {
    const alvo = acharBloco(p, id);
    if (!alvo || alvo.secao.modo !== 'fluxo') return p;
    const indice = alvo.indice + sentido;
    if (indice >= 0 && indice < alvo.secao.blocos.length) return moverBloco(p, id, { secao: alvo.secao.id, indice });
    const vizinha = p.secoes[alvo.indiceDaSecao + sentido];
    return vizinha?.modo === 'fluxo' ? moverBloco(p, id, { secao: vizinha.id, indice: sentido < 0 ? vizinha.blocos.length : 0 }) : p;
  });
  usarInterface.setState({ menu: null });
}

// ----- Páginas -----
export function adicionarPagina(modo: ModoDePagina) {
  const p = projetoAtual();
  if (!p) return;
  const id = idNovo(p);
  mudarDocumento(q => adicionarSecao(q, modo, id));
  selecionar([], id);
  rolarAte(`pagina-${id}`);
}
/** Duas páginas em fluxo seguidas são unidas; nos outros casos, a página sai com os blocos. */
export const podeJuntar = (p: Projeto, indice: number) => indice > 0 && p.secoes[indice]?.modo === 'fluxo' && p.secoes[indice - 1]?.modo === 'fluxo';
export function removerPagina(secao: string) {
  const p = projetoAtual(), indice = p?.secoes.findIndex(s => s.id === secao) ?? -1;
  if (!p || indice < 0 || p.secoes.length < 2) return;
  const junta = podeJuntar(p, indice);
  mudarDocumento(q => junta ? juntarComAnterior(q, secao) : excluirSecao(q, secao));
  selecionar([], null);
  avisar(junta ? 'Páginas reunidas' : 'Página excluída', 'Desfazer', desfazer);
}
export function passarParaLivre(secao: string) {
  const antes = projetoAtual();
  if (!antes) return;
  const medidas = medirPaginaEmFluxo(antes, secao);
  mudarDocumento(p => paraLivre(p, secao, medidas));
  const paginas = (projetoAtual()?.secoes.length ?? 0) - antes.secoes.length + 1;
  selecionar([], secao);
  avisar(paginas > 1 ? `O conteúdo ocupou ${paginas} páginas livres` : 'Página livre. Nada saiu do lugar', 'Desfazer', desfazer);
}
export function passarParaFluxo(secao: string) {
  const p = projetoAtual();
  if (!p) return;
  const passar = () => {
    mudarDocumento(q => paraFluxo(q, secao).projeto);
    selecionar([], secao);
    avisar('Página em fluxo', 'Desfazer', desfazer);
  };
  const { formasRemovidas: n } = paraFluxo(p, secao);
  if (!n) return passar();
  perguntar({
    titulo: 'Passar para o fluxo?', nao: 'Manter livre', sim: 'Passar para o fluxo', aoConfirmar: passar,
    texto: `${n === 1 ? 'A forma desta página será removida' : `As ${n} formas desta página serão removidas`}, porque formas só existem em páginas livres. Os outros blocos ficam na ordem de leitura.`,
  });
}

// ----- Elementos -----
export const verElementos = () => irPara('elementos');
export function novoElemento() {
  const voltarPara = usarInterface.getState().tela === 'montar' ? 'montar' : 'elementos';
  irPara('criar-elemento', { depois: () => porRascunho(RASCUNHO_VAZIO, { voltarPara }) });
}
export function editarElemento(nome: string) {
  const e = acharElemento(nome), voltarPara = usarInterface.getState().tela === 'montar' ? 'montar' : 'elementos';
  if (e?.tipo === 'html') irPara('criar-elemento', { depois: () => porRascunho(rascunhoDe(e), { nome, voltarPara }) });
}
/** Código com campos pergunta antes o nome de cada variável. */
export function inserirElemento(e: Elemento, destino?: Destino) {
  const campos = camposDoCodigo(e), por = (valores: Record<string, string>) => { inserir(id => elementoPreenchido(e, id, valores), destino); };
  if (!campos.length) return por({});
  perguntar({
    titulo: `Inserir “${e.rotulo}”`, texto: 'Escreva o nome das variáveis que o código vai usar, como você as criou nos blocos anteriores.',
    nao: 'Cancelar', sim: 'Inserir', campos: campos.map(nome => ({ nome, rotulo: rotuloDoCampo(nome) })),
    conferir: v => nomeDeVariavel(v) ? null : v ? 'Use só letras, números, ponto e sublinhado, começando por letra.' : 'Escreva o nome da variável.',
    aoConfirmar: por,
  });
}
/** Leva ao documento aberto e insere. */
export function usarElemento(e: Elemento) {
  if (!projetoAtual()) return avisar('Abra um documento para inserir o elemento', 'Ver projetos', () => irPara('projetos'));
  irPara('montar', { depois: () => inserirElemento(e) });
}
export function excluirDaBiblioteca(nome: string) {
  const p = projetoAtual();
  excluirElemento(nome, !!p?.secoes.some(s => s.blocos.some(b => b.tipo === 'elemento' && b.modelo === nome)));
}
/** Sem arquivos, abre a escolha do sistema; com eles, importa os que a pessoa soltou na janela. */
export const importar = async (soltos?: Iterable<File>) => importarElementos(verElementos, soltos && await lerArquivos(soltos));

export async function salvarElementoEmEdicao(inserirDepois = false) {
  const e = await salvarRascunho();
  if (!e || e.tipo !== 'html') return;
  // Cada uso guarda uma cópia: só o documento aberto acompanha a mudança (decisão 5 da seção 19.2).
  mudarDocumento(p => {
    const usa = (b: Bloco) => b.tipo === 'elemento' && b.modelo === e.nome && (b.copia?.html !== e.html || b.copia.css !== e.css);
    if (!p.secoes.some(s => s.blocos.some(usa))) return p;
    const copia = { html: e.html, css: e.css, exemplo: { ...e.exemplo } };
    return { ...p, secoes: p.secoes.map(s => s.blocos.some(usa) ? { ...s, blocos: s.blocos.map(b => usa(b) ? { ...b, copia } as Bloco : b) } : s) };
  });
  if (inserirDepois) return usarElemento(e);
  avisar('Elemento salvo na barra lateral', 'Inserir no documento', () => usarElemento(e));
}

/** Uma imagem fica de fora: o elemento guardaria só o caminho dela, que não existe em outro projeto. Importar assets embute o arquivo. */
export const podeVirarElemento = (b: Bloco) => !soLivre(b.tipo) && b.tipo !== 'imagem';
/** Bloco comum vai direto para a biblioteca; elemento abre como cópia na tela de criação. */
export async function salvarBlocoComoElemento(id: string) {
  const p = projetoAtual(), bloco = p && acharBloco(p, id)?.bloco;
  if (!bloco || !podeVirarElemento(bloco)) return;
  usarInterface.setState({ menu: null });
  if (bloco.tipo === 'elemento') {
    const modelo = acharElemento(bloco.modelo), fonte = bloco.copia ?? (modelo?.tipo === 'html' ? modelo : null);
    if (!fonte) return;
    return irPara('criar-elemento', {
      depois: () => {
        porRascunho({ rotulo: `Cópia de ${modelo?.rotulo ?? 'elemento'}`, html: fonte.html, css: fonte.css, exemplo: { ...fonte.exemplo, ...bloco.campos } }, { voltarPara: 'montar', sujo: true });
      },
    });
  }
  const { largura: _, ...copia } = bloco;
  const primeira = (bloco.tipo === 'texto' ? textoDoHtml(bloco.html) : bloco.tipo === 'codigo' ? bloco.r : 'Tabela').split('\n')[0]!.slice(0, 24);
  const salvo = await salvarElemento(blocoParaElemento(copia as Bloco, primeira, usarBiblioteca.getState().elementos.map(e => e.nome)));
  if (salvo) avisar('Elemento salvo na barra lateral', 'Ver elementos', verElementos);
}
