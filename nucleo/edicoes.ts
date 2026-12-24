import type { Bloco, Elemento, ModoDePagina, Pagina, Projeto, Secao } from './tipos';
import { acharBloco, comUso, novoId, soLivre, todosOsBlocos, usoDoElemento } from './blocos';
import { CAMPO_DO_CODIGO } from './dados-do-campo';
import { elementoParaBloco } from './elemento';
import { alterarSecao } from './livre';
import { excluirSecao, inserirBloco, moverBloco, removerBlocos, trocarBloco, trocarPapel } from './secoes';
import { objeto, validarProjeto } from './validar';

/** Onde pôr um bloco. Sem nada, no fim do documento. */
export interface LugarDoBloco { secao?: string; depois_de?: string; antes_de?: string }
type Mudancas = Record<string, unknown>;
/** Pedidos para mudar um documento sem mandar o documento inteiro. Os nomes são os que um agente de IA escreve. */
export type Edicao =
  | ({ acao: 'inserir_bloco'; bloco: Mudancas } & LugarDoBloco)
  | ({ acao: 'inserir_elemento'; nome: string; campos?: Mudancas; bloco?: Mudancas } & LugarDoBloco)
  | { acao: 'mudar_bloco'; id: string; mudancas: Mudancas }
  | ({ acao: 'mover_bloco'; id: string } & LugarDoBloco)
  | { acao: 'remover_bloco'; id: string }
  | { acao: 'inserir_secao'; modo?: ModoDePagina; depois_de?: string; fundo?: string; rodape?: boolean }
  | { acao: 'mudar_secao'; id: string; mudancas: Mudancas }
  | { acao: 'remover_secao'; id: string }
  | { acao: 'mudar_documento'; titulo?: string; pagina?: Mudancas };
export const ACOES = ['inserir_bloco', 'inserir_elemento', 'mudar_bloco', 'mover_bloco', 'remover_bloco', 'inserir_secao', 'mudar_secao', 'remover_secao', 'mudar_documento'] as const satisfies readonly Edicao['acao'][];

const LUGAR = ['secao', 'depois_de', 'antes_de'];
/** O que fica ao lado de `acao`, e onde vai o resto. */
const ACEITA: Record<Edicao['acao'], { nomes: readonly string[]; dentro?: 'bloco' | 'mudancas' | 'pagina' }> = {
  inserir_bloco: { nomes: ['bloco', ...LUGAR], dentro: 'bloco' },
  inserir_elemento: { nomes: ['nome', 'campos', 'bloco', ...LUGAR], dentro: 'bloco' },
  mudar_bloco: { nomes: ['id', 'mudancas'], dentro: 'mudancas' },
  mover_bloco: { nomes: ['id', ...LUGAR] },
  remover_bloco: { nomes: ['id'] },
  inserir_secao: { nomes: ['modo', 'depois_de', 'fundo', 'rodape'] },
  mudar_secao: { nomes: ['id', 'mudancas'], dentro: 'mudancas' },
  remover_secao: { nomes: ['id'] },
  mudar_documento: { nomes: ['titulo', 'pagina'], dentro: 'pagina' },
};
/** Uma propriedade no lugar errado sumiria sem aviso. */
function conferirNomes(e: Edicao) {
  const aceita = ACEITA[e.acao], sobram = aceita ? Object.keys(e).filter((k) => k !== 'acao' && !aceita.nomes.includes(k)) : [];
  if (sobram.length) throw Error(`${sobram.join(', ')} não ${sobram.length > 1 ? 'ficam' : 'fica'} ao lado de acao. ${aceita.dentro ? `Ponha dentro de ${aceita.dentro}` : `Aqui só cabe ${aceita.nomes.join(', ')}`}.`);
}

/** `null` tira a propriedade. Um objeto se junta ao que já existe: mudar a cor não apaga o tamanho da letra. */
function juntar(antes: Mudancas, mudancas: Mudancas, juntos: readonly string[] = []): Mudancas {
  const novo = { ...antes };
  for (const [nome, valor] of Object.entries(mudancas)) {
    if (valor === null) delete novo[nome];
    else novo[nome] = juntos.includes(nome) && objeto(valor) && objeto(novo[nome]) ? juntar(novo[nome], valor, nome === 'caixa' ? ['campos', 'fontes'] : []) : valor;
  }
  return novo;
}
const JUNTOS = ['estilo', 'moldura', 'campos', 'valores', 'fontes', 'caixa'];

function mudarBloco(b: Bloco, mudancas: Mudancas): Bloco {
  if ('id' in mudancas || ('tipo' in mudancas && mudancas.tipo !== b.tipo)) throw Error(`O id e o tipo do bloco ${b.id} não mudam. Remova o bloco e insira outro.`);
  return juntar(b as unknown as Mudancas, mudancas, JUNTOS) as unknown as Bloco;
}
/** Recusa um campo que o elemento não tem: gravado assim, ele sumiria sem aviso. */
function comCampos(b: Bloco, nome: string, campos: Mudancas): Bloco {
  const textos = Object.fromEntries(Object.entries(campos).map(([c, v]) => [c, typeof v === 'string' ? v : String(v)]));
  if (b.tipo === 'item') return { ...b, valores: { ...b.valores, ...(campos as typeof b.valores) } };
  if (b.tipo === 'codigo' && CAMPO_DO_CODIGO in textos) { b = { ...b, r: textos[CAMPO_DO_CODIGO]! }; delete textos[CAMPO_DO_CODIGO]; }
  const uso = usoDoElemento(b), sobram = Object.keys(textos).filter((c) => !uso || !Object.hasOwn(uso.campos, c));
  if (sobram.length) throw Error(`O elemento ${nome} não tem o campo ${sobram.join(', ')}. Ele tem: ${Object.keys(uso?.campos ?? {}).join(', ') || 'nenhum'}.`);
  return uso ? comUso(b, { campos: { ...uso.campos, ...textos } }) : b;
}

function destino(p: Projeto, { secao, depois_de, antes_de }: LugarDoBloco): { secao: string; indice: number } {
  const perto = depois_de ?? antes_de;
  if (perto !== undefined) {
    const alvo = acharBloco(p, perto);
    if (!alvo) throw Error(`Não há bloco ${perto} no documento.`);
    if (secao !== undefined && alvo.secao.id !== secao) throw Error(`O bloco ${perto} está na seção ${alvo.secao.id}, e não na ${secao}.`);
    return { secao: alvo.secao.id, indice: alvo.indice + (depois_de !== undefined ? 1 : 0) };
  }
  const s = secao === undefined ? p.secoes.at(-1)! : acharSecao(p, secao);
  return { secao: s.id, indice: s.blocos.length };
}
function acharSecao(p: Projeto, id: string): Secao {
  const s = p.secoes.find((q) => q.id === id);
  if (!s) throw Error(`Não há seção ${id} no documento. As seções são: ${p.secoes.map((q) => q.id).join(', ')}.`);
  return s;
}
const exigirBloco = (p: Projeto, id: string) => { const a = acharBloco(p, id); if (!a) throw Error(`Não há bloco ${id} no documento.`); return a; };

export interface ResultadoDaEdicao { projeto: Projeto; /** O id de cada bloco ou seção que nasceu, na ordem dos pedidos. */ novos: string[]; avisos: string[] }
/**
 * Aplica todos os pedidos ou nenhum: o erro diz qual deles falhou, e o documento de entrada não muda.
 * `usados`: ids que já existiram. O id é o nome do bloco no R, e nunca é reaproveitado.
 */
export function aplicarEdicoes(entrada: Projeto, edicoes: readonly Edicao[], elementos: readonly Elemento[], usados: Iterable<string> = []): ResultadoDaEdicao {
  const vistos = new Set([...usados, ...entrada.secoes.map((s) => s.id), ...todosOsBlocos(entrada).map((b) => b.id)]), novos: string[] = [];
  let p = entrada;
  const nascer = (id: string) => { vistos.add(id); novos.push(id); return id; };
  function inserir(b: Bloco, lugar: LugarDoBloco) {
    const para = destino(p, lugar), modo = acharSecao(p, para.secao).modo;
    if (soLivre(b.tipo) && modo === 'fluxo') throw Error('Uma forma só entra em seção livre.');
    p = inserirBloco(p, b, para);
  }
  function aplicar(e: Edicao) {
    conferirNomes(e);
    switch (e.acao) {
      case 'inserir_bloco': {
        if (typeof e.bloco.tipo !== 'string') throw Error('Falta o tipo do bloco.');
        const { id: _, ...dados } = e.bloco;
        return inserir({ ...dados, id: nascer(novoId(p, vistos)) } as unknown as Bloco, e);
      }
      case 'inserir_elemento': {
        const elemento = elementos.find((x) => x.nome === e.nome);
        if (!elemento) throw Error(`Não há elemento ${e.nome} na biblioteca. Há: ${elementos.map((x) => x.nome).join(', ')}.`);
        if (elemento.tipo === 'funcao' && elemento.conferir) throw Error(`O item ${e.nome} veio de fora, e a pessoa ainda não viu o código dele. Peça para ela abrir o item em Elementos, no RDarter.`);
        const b = comCampos(elementoParaBloco(elemento, nascer(novoId(p, vistos))), e.nome, e.campos ?? {});
        return inserir(e.bloco ? mudarBloco(b, e.bloco) : b, e);
      }
      case 'mudar_bloco': {
        const { bloco } = exigirBloco(p, e.id), { campos, ...resto } = e.mudancas, uso = usoDoElemento(bloco);
        p = trocarBloco(p, e.id, (b) => mudarBloco(objeto(campos) && uso ? comCampos(b, uso.modelo, campos) : b, uso || campos === undefined ? resto : e.mudancas));
        return;
      }
      case 'mover_bloco': {
        const { bloco } = exigirBloco(p, e.id);
        if (e.depois_de === e.id || e.antes_de === e.id) throw Error(`O bloco ${e.id} não pode ser movido para perto dele mesmo.`);
        // O lugar é o do documento sem o bloco: a posição dele não conta.
        const para = destino(removerBlocos(p, [e.id]), e);
        if (soLivre(bloco.tipo) && acharSecao(p, para.secao).modo === 'fluxo') throw Error('Uma forma só entra em seção livre.');
        p = moverBloco(p, e.id, para);
        return;
      }
      case 'remover_bloco': exigirBloco(p, e.id); p = removerBlocos(p, [e.id]); return;
      case 'inserir_secao': {
        const i = e.depois_de === undefined ? p.secoes.length : p.secoes.indexOf(acharSecao(p, e.depois_de)) + 1;
        let n = 1;
        while (vistos.has('s' + n)) n++;
        const secao: Secao = { id: nascer('s' + n), modo: e.modo ?? 'fluxo', ...(e.fundo !== undefined && { fundo: e.fundo }), ...(e.rodape !== undefined && { rodape: e.rodape }), blocos: [] };
        p = { ...p, secoes: [...p.secoes.slice(0, i), secao, ...p.secoes.slice(i)] };
        return;
      }
      case 'mudar_secao': {
        const s = acharSecao(p, e.id), sobram = Object.keys(e.mudancas).filter((k) => k !== 'fundo' && k !== 'rodape');
        if (sobram.length) throw Error(`Em uma seção só mudam fundo e rodape, e não ${sobram.join(', ')}.`);
        p = alterarSecao(p, s.id, (q) => juntar(q as unknown as Mudancas, e.mudancas) as unknown as Secao);
        return;
      }
      case 'remover_secao':
        acharSecao(p, e.id);
        if (p.secoes.length === 1) throw Error('O documento precisa de pelo menos uma seção.');
        p = excluirSecao(p, e.id);
        return;
      case 'mudar_documento': {
        if (e.titulo !== undefined) p = { ...p, titulo: e.titulo };
        if (e.pagina) {
          const pagina = juntar(p.pagina as unknown as Mudancas, e.pagina, ['rodape', 'cabecalho']) as unknown as Pagina;
          // Confere antes: a conta das molduras com um papel que não existe daria números sem sentido.
          conferir({ ...p, pagina });
          p = trocarPapel(p, pagina);
        }
        return;
      }
      default: throw Error(`Não conheço a ação ${String((e as { acao?: unknown }).acao)}. Use: ${ACOES.join(', ')}.`);
    }
  }
  for (const [i, e] of edicoes.entries()) {
    try { aplicar(e); conferir(p); }
    catch (erro) { throw Error(`Edição ${i + 1} de ${edicoes.length} (${e.acao}): ${erro instanceof Error ? erro.message : String(erro)} Nada foi gravado.`); }
  }
  const r = conferir(p);
  return { projeto: r.projeto, novos, avisos: r.avisos };
}
function conferir(p: Projeto) {
  const r = validarProjeto(p);
  if (!r.ok) throw Error(r.mensagem);
  return r;
}
