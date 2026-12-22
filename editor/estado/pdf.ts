import type { DestinoDoArquivo, EventoDoPdf, TipoDeArquivo } from '../../nucleo/contrato';
import { pedir, ponte } from '../ponte';
import { gravarAgora, usarDocumento } from './documento';
import { avisar, dispensarAviso, usarInterface, type JanelaDoPdf } from './interface';

let numero = 0, ultimoTipo: TipoDeArquivo = 'pdf';
const mudar = (pedido: number, m: Partial<JanelaDoPdf>) => usarInterface.setState(s => s.pdf?.pedido === pedido ? { pdf: { ...s.pdf, ...m } } : s);
const janela = () => usarInterface.getState().pdf;

/** Abre a janela Gerar PDF na escolha do nome, da pasta e do tipo. */
export async function abrirPdf() {
  const { pasta, projeto } = usarDocumento.getState();
  if (!pasta || !projeto || janela()?.situacao === 'gerando') return;
  const pedido = ++numero;
  void dispensarAviso();
  usarInterface.setState({ pdf: { pedido, etapa: 1, situacao: 'escolher' }, menu: null, seletor: null });
  // A gravação pode mudar o nome da pasta do projeto, e o nome sugerido sai dela.
  await gravarAgora();
  const agora = usarDocumento.getState(), r = await pedir(ponte().pdf.destino(agora.pasta ?? pasta, agora.projeto ?? projeto));
  if (r.ok) return mudar(pedido, { destino: { ...r.valor, tipo: ultimoTipo } });
  if (janela()?.pedido === pedido) fecharPdf();
  avisar(r.mensagem, 'Fechar');
}
export function mudarDestino(m: Partial<Pick<DestinoDoArquivo, 'nome' | 'tipo'>>) {
  const pdf = janela();
  if (!pdf?.destino) return;
  if (m.tipo) ultimoTipo = m.tipo;
  mudar(pdf.pedido, { destino: { ...pdf.destino, ...m }, existe: undefined });
}
export async function escolherPastaDoArquivo() {
  const pdf = janela();
  if (!pdf?.destino) return;
  const r = await pedir(ponte().pdf.escolherPasta(pdf.destino.pasta)), destino = janela()?.destino;
  if (!r.ok) avisar(r.mensagem, 'Fechar');
  else if (r.valor && destino) mudar(pdf.pedido, { destino: { ...destino, ...r.valor }, existe: undefined });
}
/** Use `gerarArquivo`, de navegacao.ts, que antes confere se o projeto pode rodar R. */
export async function comecarPdf() {
  const { pasta, projeto } = usarDocumento.getState(), escolha = janela();
  if (!pasta || !projeto || !escolha?.destino || escolha.situacao === 'gerando') return;
  const pedido = ++numero, { pastaCurta: _, ...destino } = escolha.destino, substituir = !!escolha.existe;
  usarInterface.setState({ pdf: { pedido, etapa: destino.tipo === 'qmd' ? 4 : 1, situacao: 'gerando', destino: escolha.destino } });
  await gravarAgora();
  if (janela()?.pedido !== pedido) return;
  const agora = usarDocumento.getState();
  const r = await pedir(ponte().pdf.gerar(pedido, agora.pasta ?? pasta, agora.projeto ?? projeto, { ...destino, ...(substituir && { substituir }) }));
  if (r.ok) return;
  if (r.codigo === 'existe') mudar(pedido, { situacao: 'escolher', existe: r.mensagem });
  else mudar(pedido, { situacao: 'erro', mensagem: r.mensagem, detalhes: r.detalhes });
}
/** Depois de um erro, volta à escolha com o que a pessoa já tinha preenchido. */
export function voltarAEscolha() {
  const pdf = janela();
  if (pdf) usarInterface.setState({ pdf: { pedido: pdf.pedido, etapa: 1, situacao: 'escolher', destino: pdf.destino } });
}
export function receberPdf(e: EventoDoPdf) {
  if (e.tipo === 'etapa') mudar(e.pedido, { etapa: e.etapa });
  else if (e.tipo === 'erro') mudar(e.pedido, { situacao: 'erro', etapa: e.etapa, bloco: e.bloco, mensagem: e.mensagem, detalhes: e.detalhes });
  else if (e.tipo === 'pronto') mudar(e.pedido, { situacao: 'pronto', etapa: 4, arquivo: e.arquivo, nome: e.nome, paginas: e.paginas, pastaCurta: e.pastaCurta, arquivos: e.arquivos });
  else if (janela()?.pedido === e.pedido) usarInterface.setState({ pdf: null });
}
/** Fecha a janela. No meio da geração, também cancela. */
export function fecharPdf() {
  const pdf = janela();
  usarInterface.setState({ pdf: null });
  if (pdf?.situacao === 'gerando') void pedir(ponte().pdf.cancelar());
}
