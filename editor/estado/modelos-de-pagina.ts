import { create } from 'zustand';
import { inserirModelo, paginaParaModelo } from '../../nucleo/modelo-de-pagina';
import type { ModeloDePagina } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { mudarDocumento, usarDocumento } from './documento';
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
    texto: 'A página vai com os textos, as imagens e as fontes. Item em R com sorteio ganha um desenho novo em cada página criada.',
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

/** Número do sorteio de um item: cabe em um inteiro do R e é curto para a pessoa anotar. */
export const sortear = () => 1 + Math.floor(Math.random() * 9999);
export async function usarModelo(m: ModeloDePagina, indice: number) {
  const { pasta, sessao } = usarDocumento.getState();
  if (!pasta || ler().inserindo) return;
  por({ inserindo: m.nome });
  try {
    const r = await pedir(ponte().modelo.usar(pasta, m.nome));
    if (!r.ok) return avisar(r.mensagem, 'Fechar');
    if (usarDocumento.getState().sessao !== sessao) return;
    let nova = '';
    mudarDocumento(p => { const feito = inserirModelo(p, r.valor, indice, sortear); nova = feito.secao; return feito.projeto; });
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
