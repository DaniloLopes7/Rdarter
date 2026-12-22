import { create } from 'zustand';
import { inserirModelo, paginaParaModelo } from '../../nucleo/modelo-de-pagina';
import type { BlocoFolhas, DesenhoDePontos, ModeloDePagina } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { mudarDocumento, usarDocumento } from './documento';
import { avisarFalhaDasFolhas, desenhar, sortearSemente } from './folhas';
import { avisar, avisarSozinho, perguntar, selecionar, usarInterface } from './interface';
import { rolarAte } from './navegacao';

export const usarModelos = create<{ modelos: readonly ModeloDePagina[]; inserindo: string | null }>()(() => ({ modelos: [], inserindo: null }));
const { getState: ler, setState: por } = usarModelos;

export async function carregarModelos() {
  const r = await pedir(ponte().modelo.listar());
  if (r.ok) por({ modelos: r.valor }); else avisar(r.mensagem, 'Fechar');
}
export function abrirModelos() {
  usarInterface.setState({ modelos: true, menu: null, seletor: null });
  void carregarModelos();
}
export const fecharModelos = () => usarInterface.setState({ modelos: false });

export function salvarPaginaComoModelo(secao: string) {
  perguntar({
    titulo: 'Salvar página como modelo', nao: 'Cancelar', sim: 'Salvar', campos: [{ nome: 'nome', rotulo: 'Nome do modelo' }],
    texto: 'A página vai com os textos, as imagens e as fontes. Cada página feita com ela ganha folhas novas, sorteadas na hora.',
    conferir: v => v ? v.length > 60 ? 'Use até 60 letras.' : null : 'Escreva um nome.',
    aoConfirmar: v => void salvar(secao, v['nome']!),
  });
}
async function salvar(secao: string, rotulo: string) {
  const lista = await pedir(ponte().modelo.listar()), { projeto, pasta } = usarDocumento.getState();
  if (!lista.ok) return avisar(lista.mensagem, 'Fechar');
  const modelo = projeto && paginaParaModelo(projeto, secao, rotulo, lista.valor.map(m => m.nome));
  if (!modelo || !pasta) return;
  const r = await pedir(ponte().modelo.salvar(pasta, modelo));
  if (!r.ok) return avisar(r.mensagem, 'Fechar');
  por({ modelos: [...lista.valor, r.valor] });
  avisar(`“${rotulo}” salvo em Meus modelos`, 'Ver modelos', abrirModelos);
}

const folhasDe = (m: ModeloDePagina) => m.secao.blocos.filter((b): b is BlocoFolhas => b.tipo === 'folhas');
/** Põe a página no lugar pedido. As folhas são desenhadas antes, para a página entrar pronta e em um passo só do desfazer. */
export async function usarModelo(m: ModeloDePagina, indice: number, doApp: boolean) {
  const { pasta, sessao } = usarDocumento.getState();
  if (!pasta || ler().inserindo) return;
  por({ inserindo: m.nome });
  try {
    const r = doApp ? { ok: true as const, valor: m } : await pedir(ponte().modelo.usar(pasta, m.nome));
    if (!r.ok) return avisar(r.mensagem, 'Fechar');
    const modelo = r.valor, sementes = folhasDe(modelo).map(sortearSemente);
    let desenhos: DesenhoDePontos[];
    try { desenhos = await Promise.all(folhasDe(modelo).map((b, i) => desenhar({ ...b, semente: sementes[i]! }))); } catch { return avisarFalhaDasFolhas(); }
    if (usarDocumento.getState().sessao !== sessao) return;
    let nova = '';
    mudarDocumento(p => {
      const fila = [...sementes], feito = inserirModelo(p, modelo, indice, () => fila.shift()!);
      nova = feito.secao;
      const secoes = feito.projeto.secoes.map(s => s.id !== nova ? s : { ...s, blocos: s.blocos.map(b => b.tipo === 'folhas' ? { ...b, desenho: desenhos[feito.folhas.indexOf(b.id)]! } : b) });
      return { ...feito.projeto, secoes };
    });
    fecharModelos();
    selecionar([], nova);
    rolarAte(`pagina-${nova}`);
  } finally { por({ inserindo: null }); }
}
/** Sai da lista na hora e do disco só quando o prazo do Desfazer passa. */
export function excluirModelo(nome: string) {
  const lugar = ler().modelos.findIndex(m => m.nome === nome), m = ler().modelos[lugar];
  if (!m) return;
  por(s => ({ modelos: s.modelos.filter(x => x !== m) }));
  const devolver = () => por(s => s.modelos.some(x => x.nome === nome) ? s : { modelos: [...s.modelos.slice(0, lugar), m, ...s.modelos.slice(lugar)] });
  avisar(`“${m.rotulo}” excluído`, 'Desfazer', devolver, async () => {
    if (ler().modelos.some(x => x.nome === nome)) return;
    const r = await pedir(ponte().modelo.excluir(nome));
    if (!r.ok) { devolver(); avisarSozinho(r.mensagem, 'Fechar'); }
  });
}
