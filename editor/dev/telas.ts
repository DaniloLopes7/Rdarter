import { GRADIENTES_PRONTOS } from '../../nucleo/cor';
import { mudarPropriedades } from '../../nucleo/elemento';
import type { Projeto } from '../../nucleo/tipos';
import { verificarAmbiente } from '../estado/ambiente';
import { usarBiblioteca } from '../estado/biblioteca';
import { porProjetoAberto } from '../estado/documento';
import { usarInterface, type Tela } from '../estado/interface';
import { porRascunho, rascunhoDe, usarRascunho } from '../estado/rascunho';
import { porResultados } from '../estado/resultados';
import { ponte } from '../ponte';
import { RELATORIO_CORRIGIDO } from './exemplos';
import type { PonteDeMemoria } from './ponte-de-memoria';
import { rodarR } from './r-simulado';

const NOMES = ['Inicio', 'Projetos', 'Main', 'CorrigirErro', 'PaginaLivre', 'Elementos', 'CriarElemento', 'CorGradiente', 'PreviaPDF', 'GerarPDF', 'Configuracoes'] as const;
type Nome = (typeof NOMES)[number];

/** `mostrado` troca o conteúdo só na memória da janela: o "disco" da ponte continua com o original. */
async function abrir(pasta: string, mostrado?: Projeto) {
  const r = await ponte().projeto.abrir(pasta);
  if (!r.ok || r.valor.situacao !== 'aberto') return;
  const { aberto } = r.valor, projeto = mostrado ? structuredClone(mostrado) : aberto.projeto;
  porProjetoAberto({ ...aberto, projeto });
  porResultados(rodarR(projeto));
}
const RELATORIO = '/exemplos/Relatório de vendas';
const ir = (tela: Tela, resto: Partial<ReturnType<typeof usarInterface.getState>> = {}) => usarInterface.setState({ tela, ...resto });

/** Mesmos estados do `STARTS` do protótipo, com o nome das capturas de `testes/referencia/`. */
const ABRIR: Record<Nome, () => void | Promise<void>> = {
  Inicio: async () => { (ponte() as PonteDeMemoria).fingir.semR(true); await verificarAmbiente(); ir('primeiro-uso'); }, Projetos: () => ir('projetos'), Elementos: () => ir('elementos'), Configuracoes: () => ir('configuracoes'), Main: () => ir('montar'),
  CorrigirErro: () => ir('montar', { selecao: ['b8'], secaoEmUso: 'q0' }),
  PaginaLivre: async () => { await abrir('/exemplos/Painel do trimestre'); ir('montar', { selecao: ['d9'], secaoEmUso: 'd1' }); },
  CriarElemento: () => ir('criar-elemento'),
  CorGradiente: () => {
    const antes = usarRascunho.getState().rascunho;
    porRascunho({ ...antes, css: mudarPropriedades(antes.css, { background: GRADIENTES_PRONTOS[0]!.valor, color: '#ffffff' }) }, { nome: 'cartao-de-indicador', sujo: true });
    usarRascunho.setState({ passado: [antes] });
    // 209 é onde o seletor cai com o gradiente recém-aberto na tela de 1440x930 do protótipo.
    ir('criar-elemento', { seletor: { alvo: 'fundo', onde: 'elemento', topo: 209, bico: true, parada: 1 } });
  },
  PreviaPDF: async () => { await abrir(RELATORIO, RELATORIO_CORRIGIDO); ir('previa'); },
  GerarPDF: async () => {
    await abrir(RELATORIO, RELATORIO_CORRIGIDO);
    ir('previa', { pdf: { pedido: 0, etapa: 4, situacao: 'pronto', arquivo: '/home/ana/Documentos/RDarter/Relatório de vendas.pdf', nome: 'Relatório de vendas.pdf', paginas: 2, pastaCurta: 'Documentos/RDarter' } });
  },
};

export async function abrirTelaPedida(nome: string | null) {
  await abrir(RELATORIO);
  const cartao = usarBiblioteca.getState().elementos.find(e => e.rotulo === 'Cartão de indicador');
  if (cartao?.tipo === 'html') porRascunho(rascunhoDe(cartao), { nome: cartao.nome });
  const pedida = NOMES.find(n => n === nome);
  if (pedida) await ABRIR[pedida]();
  else ir('projetos');
}
