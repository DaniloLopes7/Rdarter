import { createElement } from 'react';
import { acharBloco, novoBloco, novoId, soLivre, textoDoHtml, todosOsBlocos, usoDoElemento } from '../../nucleo/blocos';
import { camposDoCodigo, elementoPreenchido, nomeDeVariavel } from '../../nucleo/codigo-com-campos';
import { atualizarUso, blocoParaElemento, elementoParaBloco, mesmaCopia, rotuloDoCampo, temCodigo } from '../../nucleo/elemento';
import { arredondar, dimensoes, lugarParaNovo, tamanhoInicial } from '../../nucleo/livre';
import { PECAS } from '../../nucleo/pecas';
import { inserirPeca, mudarQuadro, QUADRO_VAZIO } from '../../nucleo/quadro';
import { adicionarSecao, duplicarBloco, excluirSecao, inserirBloco, juntarComAnterior, moverBloco, paraFluxo, paraLivre, quebrarPagina, removerBlocos, trocarBloco } from '../../nucleo/secoes';
import type { Bloco, BlocoCodigo, BlocoItem, Elemento, ElementoHtml, ModoDePagina, Projeto, Secao } from '../../nucleo/tipos';
import { medirPaginaEmFluxo } from '../livre/medir';
import { acharElemento, excluirElemento, importarElementos, lerArquivos, salvarElemento, usarBiblioteca } from './biblioteca';
import { CodigoParaConferir } from '../elementos/CodigoParaConferir';
import { pedir, ponte } from '../ponte';
import { atualizarCopias, modeloDiferente } from './copias';
import { usarConfiguracoes } from './configuracoes';
import { desfazer, idsUsados, mudarDocumento, usarDocumento } from './documento';
import { avisar, perguntar, selecionar, usarInterface, type EstadoDaInterface } from './interface';
import { medidasDosLivres } from './medidas';
import { irPara, rolarAte } from './navegacao';
import { previaDoExperimento } from './previas';
import { RASCUNHO_VAZIO, porRascunho, rascunhoDe, salvarRascunho, usarRascunho } from './rascunho';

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
    if (soLivre(bloco.tipo)) { avisar('Formas só existem em páginas livres', 'Criar página livre', () => adicionarPagina('livre')); return null; }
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

export type ItemDaPaleta = 'titulo' | 'texto' | 'codigo' | 'tabela' | 'imagem' | 'forma' | 'quebra';
export const criadorDe = (tipo: Exclude<ItemDaPaleta, 'quebra'>): CriarBloco => id => {
  const b = novoBloco(tipo, id);
  return b.tipo === 'codigo' ? { ...b, tempoLimite: usarConfiguracoes.getState().execucao.tempoLimitePadrao } : b;
};
export function inserirDaPaleta(tipo: ItemDaPaleta, destino?: Destino) {
  if (tipo === 'quebra') quebrar(destino);
  else inserir(criadorDe(tipo), destino);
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
/** A função mora na biblioteca. Se o item não está mais lá, a do documento abre como um item novo. */
export function editarFuncaoDoBloco(b: BlocoItem) {
  if (acharElemento(b.modelo)?.tipo === 'funcao') return editarElemento(b.modelo);
  irPara('criar-elemento', { depois: () => porRascunho({ ...RASCUNHO_VAZIO, rotulo: b.rotulo, r: b.r, valores: b.valores }, { modo: 'funcao', sujo: true, voltarPara: 'montar' }) });
}
export async function exportarItem(nome: string) {
  const r = await pedir(ponte().elemento.exportar(nome));
  if (!r.ok) avisar(r.mensagem, 'Fechar');
  else if (r.valor) avisar(`Item salvo em “${r.valor.arquivo.split(/[\\/]/).at(-1)}”`, 'Fechar');
}
export function editarElemento(nome: string) {
  const e = acharElemento(nome), voltarPara = usarInterface.getState().tela === 'montar' ? 'montar' : 'elementos';
  if (!e || e.tipo === 'bloco') return;
  irPara('criar-elemento', { depois: () => porRascunho(rascunhoDe(e), { nome, voltarPara, ...(e.tipo === 'funcao' && { modo: 'funcao', conferir: !!e.conferir }) }) });
}
/** Código com campos pergunta antes o nome de cada variável. */
export function inserirElemento(e: Elemento, destino?: Destino) {
  if (e.tipo === 'funcao' && e.conferir) return perguntar({
    titulo: `Você confia em “${e.rotulo}”?`, texto: createElement(CodigoParaConferir, { r: e.r }), nao: 'Cancelar', sim: 'Confiar e inserir',
    aoConfirmar: () => void (async () => { const { conferir: _, ...confiado } = e, salvo = await salvarElemento(confiado); if (salvo) inserirElemento(salvo, destino); })(),
  });
  const campos = camposDoCodigo(e), por = (valores: Record<string, string>) => { inserir(id => elementoPreenchido(e, id, valores), destino); };
  if (!campos.length) return por({});
  perguntar({
    titulo: `Inserir “${e.rotulo}”`, texto: 'Escreva o nome das variáveis que o código vai usar, como você as criou nos blocos anteriores.',
    nao: 'Cancelar', sim: 'Inserir', campos: campos.map(nome => ({ nome, rotulo: rotuloDoCampo(nome) })),
    conferir: v => nomeDeVariavel(v) ? null : v ? 'Use só letras, números, ponto e sublinhado, começando por letra.' : 'Escreva o nome da variável.',
    aoConfirmar: por,
  });
}
/** Abre Criar elemento já com a peça Código R no quadro. */
/** Põe o código em uma caixa da biblioteca. O código e as opções dele ficam como estão. */
export const porCaixa = (id: string, e: ElementoHtml) => mudarDocumento(p => trocarBloco(p, id, b => b.tipo === 'codigo' ? { ...b, aparencia: undefined, caixa: (elementoParaBloco(e, id) as BlocoCodigo).caixa } : b));
export function novaCaixaDeCodigo(codigo: string) {
  const { desenho } = inserirPeca(QUADRO_VAZIO, PECAS.find(p => p.classe === 'codigo-r')!, { x: 24, y: 24 });
  irPara('criar-elemento', { depois: () => porRascunho({ ...RASCUNHO_VAZIO, rotulo: 'Caixa de código', ...mudarQuadro(desenho, { altura: 120 }) }, { voltarPara: 'montar', sujo: true, codigo }) });
}
/** Leva ao documento aberto e insere. */
export function usarElemento(e: Elemento) {
  if (!projetoAtual()) return avisar('Abra um documento para inserir o elemento', 'Ver projetos', () => irPara('projetos'));
  irPara('montar', { depois: () => inserirElemento(e) });
}
export function excluirDaBiblioteca(nome: string) {
  const p = projetoAtual();
  excluirElemento(nome, !!p?.secoes.some(s => s.blocos.some(b => (b.tipo === 'item' ? b.modelo : usoDoElemento(b)?.modelo) === nome)));
}
/** Sem arquivos, abre a escolha do sistema; com eles, importa os que a pessoa soltou na janela. */
export const importar = async (soltos?: Iterable<File>) => importarElementos(verElementos, soltos && await lerArquivos(soltos));

export async function salvarElementoEmEdicao(inserirDepois = false) {
  const e = await salvarRascunho(await previaDoExperimento());
  if (!e || e.tipo === 'bloco') return;
  if (e.tipo === 'funcao') {
    if (inserirDepois) return usarElemento(e);
    // O documento só muda se a pessoa pedir: a função nova pode dar outro resultado em um trabalho pronto.
    const p = projetoAtual(), { elementos } = usarBiblioteca.getState(), antigos = p ? todosOsBlocos(p).filter(b => b.tipo === 'item' && b.modelo === e.nome && modeloDiferente(b, elementos)).map(b => b.id) : [];
    if (antigos.length) return avisar('Item salvo. O documento ainda usa a função anterior', 'Atualizar', () => atualizarCopias(antigos));
    return avisar('Item salvo em Meus elementos', 'Inserir no documento', () => usarElemento(e));
  }
  // Cada uso guarda uma cópia: só o documento aberto acompanha a mudança (decisão 5 da seção 19.2).
  mudarDocumento(p => {
    const usa = (b: Bloco) => { const uso = usoDoElemento(b); return uso?.modelo === e.nome && !(uso.copia && mesmaCopia(e, uso.copia)) && !(b.tipo === 'codigo' && !temCodigo(e.html)); };
    if (!p.secoes.some(s => s.blocos.some(usa))) return p;
    return { ...p, secoes: p.secoes.map(s => s.blocos.some(usa) ? { ...s, blocos: s.blocos.map(b => usa(b) ? atualizarUso(b, e) : b) } : s) };
  });
  const { codigo } = usarRascunho.getState(), p = projetoAtual();
  if (inserirDepois && codigo && temCodigo(e.html) && p && acharBloco(p, codigo)) return irPara('montar', { depois: () => { porCaixa(codigo, e); selecionar([codigo]); rolarAte(`bloco-${codigo}`); } });
  if (inserirDepois) return usarElemento(e);
  avisar('Elemento salvo em Meus elementos', 'Inserir no documento', () => usarElemento(e));
}

/** Uma imagem fica de fora: o elemento guardaria só o caminho dela, que não existe em outro projeto. Importar assets embute o arquivo. */
export const podeVirarElemento = (b: Bloco) => !soLivre(b.tipo) && b.tipo !== 'imagem';
/** Bloco comum vai direto para a biblioteca; elemento abre como cópia na tela de criação. */
export async function salvarBlocoComoElemento(id: string) {
  const p = projetoAtual(), bloco = p && acharBloco(p, id)?.bloco;
  if (!bloco || !podeVirarElemento(bloco)) return;
  usarInterface.setState({ menu: null });
  if (bloco.tipo === 'item') {
    const modelo = acharElemento(bloco.modelo), icone = modelo?.tipo === 'funcao' ? modelo.icone : 'item';
    return irPara('criar-elemento', { depois: () => porRascunho({ ...RASCUNHO_VAZIO, rotulo: `Cópia de ${bloco.rotulo}`, r: bloco.r, icone, valores: bloco.valores }, { modo: 'funcao', voltarPara: 'montar', sujo: true }) });
  }
  if (bloco.tipo === 'elemento') {
    const modelo = acharElemento(bloco.modelo), fonte = bloco.copia ?? (modelo?.tipo === 'html' ? modelo : null);
    if (!fonte) return;
    return irPara('criar-elemento', {
      depois: () => {
        porRascunho({ ...RASCUNHO_VAZIO, rotulo: `Cópia de ${modelo?.rotulo ?? 'elemento'}`, html: fonte.html, css: fonte.css, exemplo: { ...fonte.exemplo, ...bloco.campos }, fontes: { ...fonte.fontes, ...bloco.fontes } }, { voltarPara: 'montar', sujo: true });
      },
    });
  }
  const { largura: _, ...copia } = bloco;
  const primeira = (bloco.tipo === 'texto' ? textoDoHtml(bloco.html) : bloco.tipo === 'codigo' ? bloco.r : 'Tabela').split('\n')[0]!.slice(0, 24);
  const salvo = await salvarElemento(blocoParaElemento(copia as Bloco, primeira, usarBiblioteca.getState().elementos.map(e => e.nome)));
  if (salvo) avisar('Elemento salvo em Meus elementos', 'Ver elementos', verElementos);
}
