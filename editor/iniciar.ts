import { ligarAtalhos } from './atalhos';
import { receberInstalacao, verificarAmbiente } from './estado/ambiente';
import { carregarBiblioteca } from './estado/biblioteca';
import { carregarConfiguracoes } from './estado/configuracoes';
import { acompanharAgentes } from './estado/de-fora';
import { gravarAgora, usarDocumento } from './estado/documento';
import { dispensarAviso, usarInterface } from './estado/interface';
import { vigiarFontes } from './estado/fontes';
import { importar } from './estado/acoes';
import { largarAtual, largarRascunho } from './estado/navegacao';
import { receberPdf } from './estado/pdf';
import { acompanharRecentes } from './estado/recentes';
import { ligarTema } from './estado/tema';
import { observarExecucao } from './estado/resultados';
import { ponte } from './ponte';

/** Liga o app à ponte e à janela. Devolve a função que desliga tudo, usada nos testes. */
export async function iniciar(): Promise<() => void> {
  const p = ponte(), gravar = () => void gravarAgora();
  const aoEsconder = () => { if (document.visibilityState === 'hidden') gravar(); };
  const temArquivo = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  const sobre = (e: DragEvent) => { if (temArquivo(e) && !e.defaultPrevented) e.preventDefault(); };
  // Uma parte da tela que recebe arquivos (o bloco de imagem) trata o evento antes e chama preventDefault.
  const soltar = (e: DragEvent) => { if (!temArquivo(e) || e.defaultPrevented) return; e.preventDefault(); void importar(e.dataTransfer!.files); };
  window.addEventListener('blur', gravar);
  document.addEventListener('visibilitychange', aoEsconder);
  document.addEventListener('dragover', sobre);
  document.addEventListener('drop', soltar);
  const parar = [
    ligarAtalhos(), observarExecucao(), vigiarFontes(), p.pdf.aoAvancar(receberPdf), p.ambiente.aoInstalar(receberInstalacao),
    p.aoFechar(pronto => void fechar(pronto)),
    () => window.removeEventListener('blur', gravar), () => document.removeEventListener('visibilitychange', aoEsconder),
    () => document.removeEventListener('dragover', sobre), () => document.removeEventListener('drop', soltar),
  ];
  await Promise.all([carregarConfiguracoes(), carregarBiblioteca()]);
  // Depois da leitura: antes dela o tema escolhido não se conhece, e a tela piscaria.
  parar.push(ligarTema(), acompanharRecentes(), acompanharAgentes());
  const ambiente = await verificarAmbiente();
  // Quem já tem um documento aberto (exemplo de desenvolvimento) decide a própria tela.
  if (!usarDocumento.getState().projeto) usarInterface.setState({ tela: ambiente?.completo ? 'projetos' : 'primeiro-uso' });
  return () => { for (const f of parar) f(); };
}

/** Pergunta pelo elemento por salvar, termina a exclusão que esperava o Desfazer e grava. Se não der para gravar, a pessoa decide. */
async function fechar(pronto: () => void) {
  if (!await largarRascunho()) return;
  await dispensarAviso();
  if (await largarAtual()) pronto();
}
