import type { EscolhaDeAbertura, ProjetoAberto, Resposta, TentativaDeAbrir } from '../../nucleo/contrato';
import type { Projeto } from '../../nucleo/tipos';
import { acharBloco } from '../../nucleo/blocos';
import { pedir, ponte } from '../ponte';
import { avisarCopiasDiferentes } from './copias';
import { abandonarGravacao, definirReabertura, gravarAgora, porProjetoAberto, usarDocumento } from './documento';
import { avisar, avisarSozinho, conferirAviso, dispensarAviso, perguntar, selecionar, usarInterface, type Tela } from './interface';
import { usarMedidas } from './medidas';
import { abrirPdf, comecarPdf, fecharPdf } from './pdf';
import { definirAvisoDoTeste, porResultados, testar } from './resultados';
import { descartarRascunho, usarRascunho } from './rascunho';

/** Com um elemento por salvar na tela, pergunta antes de sair e devolve `true`. `sair` só roda se a pessoa confirmar. */
function perguntarPeloRascunho(sair: () => void, aoFicar?: () => void): boolean {
  const { sujo, rascunho } = usarRascunho.getState();
  if (!sujo || usarInterface.getState().tela !== 'criar-elemento') return false;
  perguntar({
    titulo: 'Sair sem salvar?', texto: `As alterações em “${rascunho.rotulo || 'Elemento sem nome'}” serão perdidas.`,
    nao: 'Continuar editando', sim: 'Sair sem salvar', apaga: true, aoConfirmar: sair, aoCancelar: aoFicar,
  });
  return true;
}
/** Para fechar a janela: devolve falso se a pessoa prefere continuar no elemento. */
export const largarRascunho = () => new Promise<boolean>(pronto => { if (!perguntarPeloRascunho(() => pronto(true), () => pronto(false))) pronto(true); });

/** Troca de tela. Grava o documento e, ao sair de um elemento com mudanças, pergunta antes. */
export function irPara(tela: Tela, { forcar = false, depois }: { forcar?: boolean; depois?: () => void } = {}) {
  const { tela: atual, aviso } = usarInterface.getState();
  if (atual === 'criar-elemento' && tela !== atual) {
    if (!forcar && perguntarPeloRascunho(() => irPara(tela, { forcar: true, depois }))) return;
    descartarRascunho();
  }
  void gravarAgora();
  fecharPdf();
  // Um aviso com prazo de Desfazer continua valendo na outra tela.
  if (aviso && !aviso.aoExpirar) void dispensarAviso();
  usarInterface.setState(s => ({ tela, recentes: false, menu: null, seletor: null, editando: null, lugar: null, selecao: s.selecao.length > 1 ? s.selecao.slice(0, 1) : s.selecao }));
  depois?.();
}

const POR_VEZ = 60, TENTATIVAS = 25;
/** Rola a coluna até o item. A tela pode ainda estar carregando, e por isso tenta por até 1,5 segundo. */
export function rolarAte(idNoDom: string, tentativa = 0) {
  setTimeout(() => {
    const item = document.getElementById(idNoDom), caixa = item?.closest('.rd-corpo');
    if (item && caixa) caixa.scrollTop += item.getBoundingClientRect().top - caixa.getBoundingClientRect().top - 110;
    else if (tentativa < TENTATIVAS) rolarAte(idNoDom, tentativa + 1);
  }, POR_VEZ);
}
/** Abre Montar com o bloco selecionado e visível. */
export function mostrarBloco(id: string) {
  irPara('montar', {
    depois: () => {
      const { projeto } = usarDocumento.getState(), alvo = projeto && acharBloco(projeto, id);
      if (!alvo) return;
      selecionar([id], alvo.secao.id);
      rolarAte(`bloco-${id}`);
    },
  });
}

// ----- Projetos -----
/** Grava antes de trocar de projeto ou fechar. Se não der, a pessoa escolhe entre ficar e perder as mudanças. */
export async function largarAtual(): Promise<boolean> {
  if (await gravarAgora()) return true;
  return new Promise(pronto => perguntar({
    titulo: 'Sair sem salvar?', texto: 'O projeto aberto não pôde ser gravado. As últimas alterações serão perdidas.',
    nao: 'Continuar editando', sim: 'Sair sem salvar', apaga: true,
    aoConfirmar: () => { abandonarGravacao(); pronto(true); }, aoCancelar: () => pronto(false),
  }));
}

export function receberAberto(aberto: ProjetoAberto, tela?: 'montar' | 'previa') {
  porProjetoAberto(aberto);
  conferirAviso();
  usarMedidas.setState({ alturas: {} });
  porResultados(aberto.resultados);
  usarInterface.setState({ selecao: [], secaoEmUso: null, editando: null, menu: null, seletor: null, lugar: null });
  if (tela) irPara(tela);
  const { sessao } = usarDocumento.getState();
  if (aberto.avisos.length) avisarSozinho(aberto.avisos.join('\n'), 'Fechar', undefined, { persistente: aberto.avisos.length > 1, vale: () => usarDocumento.getState().sessao === sessao });
  else avisarCopiasDiferentes();
}
definirReabertura(aberto => receberAberto(aberto));

let ultimaAbertura = 0;
async function abrirCom(pedido: () => Promise<Resposta<TentativaDeAbrir>>, tela: 'montar' | 'previa'): Promise<boolean> {
  const minha = ++ultimaAbertura;
  if (!await largarAtual() || minha !== ultimaAbertura) return false;
  const r = await pedir(pedido());
  if (minha !== ultimaAbertura) return false;
  if (!r.ok) { if (r.codigo !== 'cancelado') avisar(r.mensagem, 'Fechar'); return false; }
  if (r.valor.situacao === 'aberto') { receberAberto(r.valor.aberto, tela); return true; }
  const { arquivo, titulo, blocosR } = r.valor;
  const abrirAssim = (escolha: EscolhaDeAbertura) => abrirCom(() => ponte().projeto.abrirArquivo(arquivo, escolha), tela);
  return new Promise(pronto => perguntar({
    titulo: /\.(r|rmd|qmd)$/i.test(arquivo) ? 'Você confia no código deste arquivo?' : 'Você confia neste projeto?',
    texto: `“${titulo}” tem ${blocosR} ${blocosR === 1 ? 'bloco' : 'blocos'} de código R. Ao abrir, o código roda com as suas permissões neste computador.`,
    nao: 'Cancelar', sim: 'Confiar e abrir', outra: { texto: 'Abrir sem rodar', aoClicar: () => void abrirAssim('sem-rodar').then(pronto) },
    aoConfirmar: () => void abrirAssim('confiar').then(pronto), aoCancelar: () => pronto(false),
  }));
}

/** Abre um projeto da lista. Se já é o aberto, só troca de tela. */
export function abrirProjeto(pasta: string, tela: 'montar' | 'previa' = 'montar'): Promise<boolean> {
  if (usarDocumento.getState().pasta === pasta) { irPara(tela); return Promise.resolve(true); }
  return abrirCom(() => ponte().projeto.abrir(pasta), tela);
}
/** Botão "Abrir arquivo": a escolha é do sistema. */
export const abrirArquivo = () => abrirCom(() => ponte().projeto.escolherArquivo(), 'montar');

export async function criarProjeto(projeto: Projeto): Promise<boolean> {
  const minha = ++ultimaAbertura;
  if (!await largarAtual() || minha !== ultimaAbertura) return false;
  const r = await pedir(ponte().projeto.criar(projeto));
  if (minha !== ultimaAbertura) return false;
  if (!r.ok) { avisar(r.mensagem, 'Fechar'); return false; }
  receberAberto(r.valor, 'montar');
  return true;
}

// ----- Testar e gerar -----
/** Em projeto aberto sem rodar, pede a confiança antes. */
function comPermissao(f: () => void) {
  const { semRodar, pasta, sessao } = usarDocumento.getState();
  if (!semRodar || !pasta) return f();
  perguntar({
    titulo: 'Você confia neste projeto?', texto: 'O código R roda com as suas permissões neste computador.', nao: 'Cancelar', sim: 'Confiar e rodar',
    aoConfirmar: () => void (async () => {
      await gravarAgora();
      const atual = usarDocumento.getState().pasta ?? pasta;
      const r = await pedir(ponte().projeto.abrirArquivo(`${atual}/projeto.json`, 'confiar'));
      if (usarDocumento.getState().sessao !== sessao) return;
      if (!r.ok) return avisar(r.mensagem, 'Fechar');
      if (r.valor.situacao !== 'aberto') return;
      usarDocumento.setState({ semRodar: false, marca: r.valor.aberto.marca });
      f();
    })(),
  });
}
export const testarTudo = () => comPermissao(() => void testar({ comAviso: true }));
export const gerarPdf = () => void abrirPdf();
/** O .qmd só copia o documento, sem rodar o R: não precisa da permissão. */
export const gerarArquivo = () => usarInterface.getState().pdf?.destino?.tipo === 'qmd' ? void comecarPdf() : comPermissao(() => void comecarPdf());

definirAvisoDoTeste((erros, desde, vale) => {
  if (erros.length) avisarSozinho(erros.length === 1 ? '1 bloco com erro' : `${erros.length} blocos com erro`, 'Mostrar', () => mostrarBloco(erros[0]!), { desde, vale });
  else avisarSozinho('Todos os blocos rodaram sem erro', 'Gerar PDF', gerarPdf, { desde, vale });
});
