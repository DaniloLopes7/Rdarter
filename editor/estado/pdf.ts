import type { EventoDoPdf } from '../../nucleo/contrato';
import { pedir, ponte } from '../ponte';
import { gravarAgora, usarDocumento } from './documento';
import { dispensarAviso, usarInterface, type JanelaDoPdf } from './interface';

let numero = 0;
const mudar = (pedido: number, m: Partial<JanelaDoPdf>) => usarInterface.setState(s => s.pdf?.pedido === pedido ? { pdf: { ...s.pdf, ...m } } : s);

/** Abre a janela Gerar PDF e começa. Use `gerarPdf`, de navegacao.ts, que antes confere se o projeto pode rodar R. */
export async function comecarPdf() {
  const { pasta, projeto } = usarDocumento.getState();
  if (!pasta || !projeto || usarInterface.getState().pdf?.situacao === 'gerando') return;
  const pedido = ++numero;
  void dispensarAviso();
  usarInterface.setState({ pdf: { pedido, etapa: 1, situacao: 'gerando' }, menu: null, seletor: null });
  await gravarAgora();
  if (usarInterface.getState().pdf?.pedido !== pedido) return;
  // A gravação pode ter mudado o nome da pasta.
  const agora = usarDocumento.getState();
  const r = await pedir(ponte().pdf.gerar(pedido, agora.pasta ?? pasta, agora.projeto ?? projeto));
  if (!r.ok) mudar(pedido, { situacao: 'erro', mensagem: r.mensagem, detalhes: r.detalhes });
}
export function receberPdf(e: EventoDoPdf) {
  if (e.tipo === 'etapa') mudar(e.pedido, { etapa: e.etapa });
  else if (e.tipo === 'erro') mudar(e.pedido, { situacao: 'erro', etapa: e.etapa, bloco: e.bloco, mensagem: e.mensagem, detalhes: e.detalhes });
  else if (e.tipo === 'pronto') mudar(e.pedido, { situacao: 'pronto', etapa: 4, arquivo: e.arquivo, nome: e.nome, paginas: e.paginas, pastaCurta: e.pastaCurta });
  else if (usarInterface.getState().pdf?.pedido === e.pedido) usarInterface.setState({ pdf: null });
}
/** Fecha a janela. No meio da geração, também cancela. */
export function fecharPdf() {
  const { pdf } = usarInterface.getState();
  usarInterface.setState({ pdf: null });
  if (pdf?.situacao === 'gerando') void pedir(ponte().pdf.cancelar());
}
