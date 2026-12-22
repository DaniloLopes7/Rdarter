// Formatos de projeto.json. Mudou aqui? Mude junto validar.ts, migrar.ts e os testes.

export type NomeDeTema = 'branco' | 'azul' | 'verde' | 'amarelo';
export type NomeDeFonte = 'Times New Roman' | 'Inter' | 'JetBrains Mono';
export type TamanhoDePapel = 'A4' | 'A5' | 'A3' | 'Carta' | 'Ofício';
export type ModoDePagina = 'fluxo' | 'livre';

export interface Estilo {
  tema?: NomeDeTema;
  fundo?: string;
  cor?: string;
  fonte?: NomeDeFonte;
  tamanho?: number;
  entrelinha?: number;
  alinhamento?: 'left' | 'center' | 'right';
  negrito?: boolean;
  italico?: boolean;
  sublinhado?: boolean;
  riscado?: boolean;
  recuo?: number;
  borda?: boolean | number;
  tamanhoCodigo?: number;
}

/** Milímetros, com uma casa, a partir da borda da folha. */
export interface Moldura { x: number; y: number; largura: number; altura: number; alturaAutomatica: boolean }

interface BlocoBase {
  id: string;
  largura?: 'inteira' | 'meia';
  moldura?: Moldura;
  camada?: number;
  escala?: number;
  travado?: boolean;
  grupo?: string;
  estilo?: Estilo;
}

export interface BlocoTexto extends BlocoBase { tipo: 'texto'; html: string }
export interface BlocoCodigo extends BlocoBase {
  tipo: 'codigo'; r: string;
  mostrarCodigo?: boolean; mostrarResultado?: boolean; executar?: boolean; tempoLimite?: number;
}
export interface BlocoTabela extends BlocoBase { tipo: 'tabela'; linhas: string[][]; alinhamentos?: ('left' | 'center' | 'right')[] }
export interface BlocoImagem extends BlocoBase {
  tipo: 'imagem'; arquivo: string; descricao?: string; enquadramento?: 'preencher' | 'inteira';
  /** Só em fluxo: porcentagem da largura útil, de 10 a 100. */
  larguraPorcento?: number; legenda?: string;
}
export interface CopiaDeElemento { html: string; css: string; exemplo?: Record<string, string> }
export interface BlocoElemento extends BlocoBase { tipo: 'elemento'; modelo: string; campos: Record<string, string>; copia?: CopiaDeElemento }
export interface BlocoForma extends BlocoBase { tipo: 'forma'; forma: 'retangulo' | 'oval' | 'linha'; cantos?: number; opacidade?: number }

export type Bloco = BlocoTexto | BlocoCodigo | BlocoTabela | BlocoImagem | BlocoElemento | BlocoForma;
export type TipoDeBloco = Bloco['tipo'];

export interface Secao { id: string; modo: ModoDePagina; rodape?: boolean; blocos: Bloco[] }

export interface Pagina {
  tamanho: TamanhoDePapel; orientacao: 'retrato' | 'paisagem'; margemVertical: number; margemLateral: number;
  rodape: { numero: boolean; titulo: boolean; data: boolean };
}

export interface Projeto { formato: 'rdarter/projeto'; versao: 2; titulo: string; pagina: Pagina; secoes: Secao[] }

interface ElementoBase { formato: 'rdarter/elemento'; versao: 2; nome: string; rotulo: string }
export interface ElementoHtml extends ElementoBase { tipo: 'html'; campos: string[]; exemplo: Record<string, string>; html: string; css: string }
export interface ElementoDeBloco extends ElementoBase { tipo: 'bloco'; bloco: Bloco }
export type Elemento = ElementoHtml | ElementoDeBloco;

export interface Configuracoes {
  versao: 2;
  r: { caminho: string | null; idioma: string };
  execucao: { testarEnquantoEscrevo: boolean; esperaSegundos: number; tempoLimitePadrao: number };
  seguranca: { avisarProjetoDesconhecido: boolean; pastasConfiaveis: string[] };
  pastas: { projetos: string; elementos: string };
  recentes: string[];
}

// Resultado do R (seção 9.3)
export interface MensagemDoR { mensagem: string; linha: number }
export interface ResultadoDeBloco {
  status: 'ok' | 'erro' | 'tempo';
  saida: string[]; avisos: MensagemDoR[]; erros: MensagemDoR[];
  /** Endereços prontos para <img src>, no protocolo rdarter:. */
  graficos: string[];
}
