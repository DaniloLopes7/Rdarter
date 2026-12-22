import { app, protocol, session } from 'electron';
import { join } from 'node:path';
import { argumentos } from '../cli/argumentos';
import { lerDocumento } from '../cli/documento';
import { ELEMENTOS_DO_APP } from '../nucleo/prontos';
import { programas } from './ambiente';
import { caminhoSeguro, nomeSeguro } from './disco';
import { criarPdf } from './gerar-pdf';
import { imprimir, limpar, servirImpressao } from './impressao';
import { servirImagem } from './protocolo';
import { fecharSessao } from './seguranca';

/** `rdarter pdf`, dentro do Electron e sem janela visível. Devolve o código de saída. */
export async function gerarNaLinha(args: string[]): Promise<number> {
  // A janela oculta é destruída entre as etapas, e sem este ouvinte o Electron encerraria o app ali.
  app.on('window-all-closed', () => {});
  await app.whenReady();
  // Quem chamou sabe, por este aviso, que uma falha daqui em diante já vem explicada.
  process.send?.('ligado');
  const { arquivo, saida } = argumentos(['pdf', ...args]);
  const { pasta, projeto } = await lerDocumento(arquivo);
  const permitidas = new Set([pasta]);
  fecharSessao(session.defaultSession);
  protocol.handle('rdarter', pedido => new URL(pedido.url).host === 'impressao' ? servirImpressao(pedido.url) : servirImagem(pedido.url, permitidas));
  let codigo = 1;
  const pdf = criarPdf({
    raiz: join(__dirname, '..'), imprimir, limpar,
    autorizar: async origem => { if (origem !== pasta) throw Error('Pasta inválida.'); },
    programas: () => programas(), tempoLimite: async () => 10, elementos: async () => ELEMENTOS_DO_APP,
    destinoPdf: () => caminhoSeguro(pasta, nomeSeguro(projeto.titulo) + '.pdf'),
    abrir: async () => '', mostrar: () => {},
    emitir(e) {
      if (e.tipo === 'pronto') { console.log(e.arquivo); codigo = 0; }
      if (e.tipo === 'erro') console.error((e.bloco ? 'Bloco ' + e.bloco + ': ' : '') + e.mensagem);
      if (e.tipo === 'cancelado') { console.error('Geração cancelada.'); codigo = 130; }
    },
  });
  for (const sinal of ['SIGINT', 'SIGTERM'] as const) process.once(sinal, () => pdf.cancelarTudo());
  await pdf.executar(1, pasta, projeto, saida);
  return codigo;
}
