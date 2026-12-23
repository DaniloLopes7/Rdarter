import type { ReactNode } from 'react';
import { create } from 'zustand';
import type { DestinoDoArquivo, EtapaDoPdf } from '../../nucleo/contrato';

export type Tela = 'primeiro-uso' | 'projetos' | 'elementos' | 'configuracoes' | 'criar-elemento' | 'montar' | 'previa';

export interface Aviso {
  persistente?: boolean;
  numero: number; texto: string; botao: string; aoClicar: () => void;
  /** Roda quando o aviso sai sem o clique: tempo esgotado, outro aviso no lugar ou app fechando. */
  aoExpirar?: () => void | Promise<void>;
  /** Aviso automático: deixa de fazer sentido quando devolve falso, por exemplo depois de abrir outro projeto. */
  vale?: () => boolean;
}
export interface Pergunta {
  titulo: string; texto: ReactNode; nao: string; sim: string;
  /** Recebe o que a pessoa escreveu em `campos`. */
  aoConfirmar: (valores: Record<string, string>) => void;
  campos?: readonly { nome: string; rotulo: string }[];
  /** Diz o que há de errado com o valor de um campo, ou `null`. */
  conferir?: (valor: string) => string | null;
  /** `fechou` é verdadeiro com Esc, ou quando outra pergunta toma o lugar: a pessoa não escolheu nenhum dos botões. */
  aoCancelar?: (fechou: boolean) => void;
  /** Botão vermelho, para o que apaga ou perde trabalho. */
  apaga?: boolean;
  /** Terceira saída, entre as duas. */
  outra?: { texto: string; aoClicar: () => void };
}
export type MenuAberto =
  | { tipo: 'bloco'; id: string; /** Página livre: posição em px dentro da folha. */ x?: number; y?: number }
  | { tipo: 'elemento'; nome: string; /** px dentro da janela. */ x: number; y: number };

export interface SeletorAberto {
  alvo: 'fundo' | 'texto'; onde: 'bloco' | 'elemento' | 'pagina' | 'ajuste';
  /** Com `onde: 'ajuste'`: o nome do ajuste de cor de um item em R, no bloco selecionado ou no item em criação. */
  ajuste?: string; doRascunho?: boolean;
  /** Com `onde: 'pagina'`: a página que muda. Sem ela, a cor é do documento todo. */
  secao?: string;
  /** px a partir do topo da janela, já limitado para caber. */
  topo: number;
  /** Mostra a ponta que liga o seletor ao botão. */
  bico: boolean;
  /** Parada do gradiente que abre escolhida. */
  parada: number;
}
export interface JanelaDoPdf {
  pedido: number; etapa: EtapaDoPdf; situacao: 'escolher' | 'gerando' | 'erro' | 'pronto';
  /** Falta enquanto a sugestão do app não chega. */
  destino?: DestinoDoArquivo & { pastaCurta: string };
  /** Já há um arquivo com este nome: o próximo clique troca. */
  existe?: string;
  arquivos?: number;
  bloco?: string; mensagem?: string; detalhes?: string;
  arquivo?: string; nome?: string; paginas?: number; pastaCurta?: string;
}
/** Onde a linha lilás mostra que o bloco vai cair, na página em fluxo. */
export interface LugarDeSoltar { secao: string; indice: number }

export interface EstadoDaInterface {
  tela: Tela;
  /** O primeiro é o principal. */
  selecao: readonly string[];
  /** Última página em que a pessoa clicou. */
  secaoEmUso: string | null;
  /** Bloco de página livre com o texto ou a tabela em edição. */
  editando: string | null;
  menu: MenuAberto | null;
  seletor: SeletorAberto | null;
  pdf: JanelaDoPdf | null;
  /** Janela dos modelos de página aberta. */
  modelos: boolean;
  /** Janela com todos os documentos recentes. */
  recentes: boolean;
  aviso: Aviso | null;
  pergunta: Pergunta | null;
  grade: boolean;
  /** Largura da folha livre na tela, de 0,6 a 2,5. */
  zoomDaFolha: number;
  /** De 0,4 a 2, em passos de 0,15. */
  zoomDaPrevia: number;
  /** Zoom efetivo mostrado no cabeçalho, em %. A Prévia informa. */
  porcentagemDaPrevia: number | null;
  lugar: LugarDeSoltar | null;
}

export const usarInterface = create<EstadoDaInterface>()(() => ({
  tela: 'projetos', selecao: [], secaoEmUso: null, editando: null, menu: null, seletor: null, pdf: null, modelos: false, recentes: false, aviso: null, pergunta: null,
  grade: false, zoomDaFolha: 1, zoomDaPrevia: 1, porcentagemDaPrevia: null, lugar: null,
}));

const mudar = usarInterface.setState;

/** Trocar a seleção fecha o menu, o seletor e a edição. */
export function selecionar(ids: readonly string[], secao?: string | null) {
  mudar(s => ({
    selecao: ids.length === s.selecao.length && ids.every((id, i) => id === s.selecao[i]) ? s.selecao : ids,
    menu: null, seletor: null, editando: null, ...(secao === undefined ? {} : { secaoEmUso: secao }),
  }));
}
export const editar = (id: string | null) => mudar({ editando: id });
export const abrirMenu = (menu: MenuAberto) => mudar({ menu, seletor: null });
export const fecharMenu = () => mudar({ menu: null });
export const fecharSeletor = () => mudar({ seletor: null });
export const abrirRecentes = () => mudar({ recentes: true, menu: null, seletor: null });
export const fecharRecentes = () => mudar({ recentes: false });
export const alternarGrade = () => mudar(s => ({ grade: !s.grade }));

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5];
export const mudarZoomDaFolha = (passo: 1 | -1) => mudar(s => ({ zoomDaFolha: ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(s.zoomDaFolha) + passo))] ?? 1 }));
export const mudarZoomDaPrevia = (passo: 1 | -1) => mudar(s => ({ zoomDaPrevia: Math.round(Math.min(2, Math.max(0.4, s.zoomDaPrevia + passo * 0.15)) * 100) / 100 }));

const DURACAO_DO_AVISO = 7000;
let relogio: ReturnType<typeof setTimeout> | undefined, numero = 0;
/** Avisos automáticos que esperam o Desfazer da tela sair. */
let espera: Aviso[] = [];

function mostrarAviso(aviso: Aviso) {
  clearTimeout(relogio);
  mudar({ aviso });
  if (!aviso.persistente) relogio = setTimeout(() => void dispensarAviso(), DURACAO_DO_AVISO);
}
/** Tira o aviso da tela e põe o próximo da espera, se ainda valer. */
function tirarAviso() {
  clearTimeout(relogio);
  espera = espera.filter(a => a.vale?.() ?? true);
  const proximo = espera.shift();
  if (proximo) mostrarAviso(proximo); else mudar({ aviso: null });
}

/** Resposta ao que a pessoa acabou de fazer. Um aviso por vez, por 7 segundos e sempre com uma ação. O novo substitui o anterior. */
export function avisar(texto: string, botao: string, aoClicar: () => void = () => {}, aoExpirar?: () => void | Promise<void>) {
  const anterior = usarInterface.getState().aviso;
  mostrarAviso({ numero: ++numero, texto, botao, aoClicar, aoExpirar });
  void anterior?.aoExpirar?.();
}
/**
 * Aviso que ninguém pediu: vem do teste automático, da gravação ou da abertura de um projeto.
 * Nunca encerra um que oferece Desfazer, porque isso executaria a exclusão antes do prazo: espera a vez dele.
 * `desde` é o número do último aviso quando a pessoa fez o pedido: ela pode substituir o que já estava na tela.
 */
export function avisarSozinho(texto: string, botao: string, aoClicar: () => void = () => {}, { vale, desde = 0, persistente }: { vale?: () => boolean; desde?: number; persistente?: boolean } = {}) {
  const { aviso } = usarInterface.getState();
  if (aviso?.botao !== 'Desfazer' || aviso.numero <= desde) {
    mostrarAviso({ numero: ++numero, texto, botao, aoClicar, vale, persistente });
    void aviso?.aoExpirar?.();
  } else espera = [...espera.filter(a => a.texto !== texto), { numero: ++numero, texto, botao, aoClicar, vale, persistente }];
}
export const ultimoAviso = () => numero;
/** Depois de trocar de projeto: tira o aviso automático que falava do anterior. */
export function conferirAviso() {
  if (usarInterface.getState().aviso?.vale?.() === false) tirarAviso();
}
/** Ao fechar o app, espere a promessa: ela termina a exclusão que aguardava o Desfazer. */
export async function dispensarAviso(): Promise<void> {
  const { aviso } = usarInterface.getState();
  if (!aviso) return;
  tirarAviso();
  await aviso.aoExpirar?.();
}
export function clicarNoAviso() {
  const { aviso } = usarInterface.getState();
  tirarAviso();
  aviso?.aoClicar();
}

export function perguntar(pergunta: Pergunta) {
  const anterior = usarInterface.getState().pergunta;
  mudar({ pergunta, menu: null, seletor: null });
  anterior?.aoCancelar?.(true);
}
export function responder(como: 'sim' | 'nao' | 'outra' | 'fechar', valores: Record<string, string> = {}) {
  const { pergunta } = usarInterface.getState();
  mudar({ pergunta: null });
  if (como === 'sim') pergunta?.aoConfirmar(valores);
  else if (como === 'outra') pergunta?.outra?.aoClicar();
  else pergunta?.aoCancelar?.(como === 'fechar');
}

/** Abre o seletor de cor preso ao botão clicado, ou fecha se já era ele. `lado` diz se abre abaixo ou acima. */
export function abrirSeletor(alvo: 'fundo' | 'texto', onde: SeletorAberto['onde'], botao: Element, lado: 'baixo' | 'cima', comGradiente = false, secao?: string, ajuste?: Pick<SeletorAberto, 'ajuste' | 'doRascunho'>) {
  const { seletor: aberto } = usarInterface.getState();
  if (aberto?.alvo === alvo && aberto.onde === onde && aberto.secao === secao && aberto.ajuste === ajuste?.ajuste) return fecharSeletor();
  const janela = botao.closest('.rd-janela')?.getBoundingClientRect(), r = botao.getBoundingClientRect();
  if (!janela) return;
  const minima = alvo === 'texto' ? 400 : 612, desejada = alvo === 'texto' ? 520 : comGradiente ? 662 : 574;
  const y = lado === 'cima' ? r.top - janela.top - desejada - 14 : r.bottom - janela.top + 10;
  const topo = Math.max(12, Math.min(y, janela.height - minima - 12));
  mudar({ seletor: { alvo, onde, secao, ...ajuste, topo, bico: lado === 'baixo' && Math.abs(topo - y) < 1, parada: 0 }, menu: null });
}
