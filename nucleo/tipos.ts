// Formatos de projeto.json. Mudou aqui? Mude junto validar.ts, migrar.ts e os testes.

export type NomeDeTema = 'branco' | 'azul' | 'verde' | 'amarelo';
/** Uma do catálogo do app (nucleo/fontes.ts) ou o nome de uma importada em `Projeto.fontes`. */
export type NomeDeFonte = string;
export type TamanhoDePapel = 'A4' | 'A5' | 'A3' | 'Carta' | 'Ofício';
export type ModoDePagina = 'fluxo' | 'livre';

export interface Estilo {
  tema?: NomeDeTema;
  fundo?: string;
  cor?: string;
  fonte?: NomeDeFonte;
  tamanho?: number;
  entrelinha?: number;
  alinhamento?: 'left' | 'center' | 'right' | 'justify';
  /** De 100 a 900. O negrito vale mais que ele. */
  peso?: number;
  /** Espaço entre as letras, em partes do tamanho da letra (em). */
  espacamento?: number;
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
  /** 'cartao': barra com título, cores no código e cada saída logo abaixo da linha que a gerou. */
  aparencia?: 'cartao'; titulo?: string;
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

/** Medidas em pontos; a última coluna e a última linha podem ficar cortadas. `pontos`: um bit por casa, linha a linha, em base64. */
export interface DesenhoDePontos { largura: number; altura: number; pontos: string }
export interface BlocoFolhas extends BlocoBase {
  tipo: 'folhas'; composicao: 'capa' | 'capitulo';
  /** A mesma semente, com a mesma medida, dá o mesmo desenho. */
  semente: number;
  /** De 0 a 0,9: quanto da altura fica livre acima das plantas. */
  topo: number;
  /** Guardado no projeto: o documento não muda se o gerador mudar. */
  desenho?: DesenhoDePontos;
}

export type Bloco = BlocoTexto | BlocoCodigo | BlocoTabela | BlocoImagem | BlocoElemento | BlocoForma | BlocoFolhas;
export type TipoDeBloco = Bloco['tipo'];

export interface Secao { id: string; modo: ModoDePagina; rodape?: boolean; /** Cor ou gradiente da folha. Vale mais que o do documento. */ fundo?: string; blocos: Bloco[] }

export interface Pagina {
  tamanho: TamanhoDePapel; orientacao: 'retrato' | 'paisagem'; margemVertical: number; margemLateral: number;
  rodape: { numero: boolean; titulo: boolean; data: boolean };
  /** Cor ou gradiente de todas as folhas. */
  fundo?: string;
  /** Não aparece em página livre com o rodapé desligado. */
  cabecalho?: { texto: string; numero: boolean; fonte?: NomeDeFonte; cor?: string };
  /** Número da primeira folha. Sem ele, 1. */
  primeiraPagina?: number;
}
export interface FonteDoProjeto {
  nome: string;
  /** Caminho dentro da pasta do projeto. */
  arquivo: string;
  peso: number;
  /** Só em fonte variável. */
  pesoMaximo?: number;
  italico: boolean;
}

export interface Projeto { formato: 'rdarter/projeto'; versao: 2; titulo: string; pagina: Pagina; fontes?: FonteDoProjeto[]; secoes: Secao[] }

interface ElementoBase { formato: 'rdarter/elemento'; versao: 2; nome: string; rotulo: string }
export interface ElementoHtml extends ElementoBase { tipo: 'html'; campos: string[]; exemplo: Record<string, string>; html: string; css: string }
export interface ElementoDeBloco extends ElementoBase { tipo: 'bloco'; bloco: Bloco }
export type Elemento = ElementoHtml | ElementoDeBloco;

/** Uma página guardada para usar em outros documentos. */
export interface ModeloDePagina {
  formato: 'rdarter/modelo-de-pagina'; versao: 1; nome: string; rotulo: string;
  papel: Pick<Pagina, 'tamanho' | 'orientacao'>; secao: Secao; fontes?: FonteDoProjeto[];
  /** Imagens e fontes que a página usa: caminho no projeto e conteúdo em base64. */
  arquivos?: Record<string, string>;
}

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
  saida: string[];
  /** Linha do código em que termina a expressão que gerou cada item de `saida`. */
  linhas?: number[];
  avisos: MensagemDoR[]; erros: MensagemDoR[];
  /** Endereços prontos para <img src>, no protocolo rdarter:. */
  graficos: string[];
}
