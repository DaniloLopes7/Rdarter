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
  /** Caixa feita em Criar elemento, em volta do código e do resultado. Vale mais que `aparencia`. */
  caixa?: UsoDoElemento & { copia: CopiaDeElemento };
}
export interface BlocoTabela extends BlocoBase { tipo: 'tabela'; linhas: string[][]; alinhamentos?: ('left' | 'center' | 'right')[] }
export interface BlocoImagem extends BlocoBase {
  tipo: 'imagem'; arquivo: string; descricao?: string; enquadramento?: 'preencher' | 'inteira';
  /** Só em fluxo: porcentagem da largura útil, de 10 a 100. */
  larguraPorcento?: number; legenda?: string;
  /** Raio do canto, em px, de 0 a 60. Sem ele, 14 em página livre e 10 em fluxo. */
  cantos?: number;
}
/** Nome do campo e nome da fonte. O campo que não está aqui segue a fonte do elemento. */
export type FontesDosCampos = Record<string, string>;
export interface CopiaDeElemento { html: string; css: string; exemplo?: Record<string, string>; fontes?: FontesDosCampos }
/** Um elemento da biblioteca dentro do documento: a cópia dele e o que muda neste uso. */
export interface UsoDoElemento { modelo: string; campos: Record<string, string>; /** Só neste uso. Vale mais que as da cópia. */ fontes?: FontesDosCampos; copia?: CopiaDeElemento }
export interface BlocoElemento extends BlocoBase, UsoDoElemento { tipo: 'elemento' }
export interface BlocoForma extends BlocoBase { tipo: 'forma'; forma: 'retangulo' | 'oval' | 'linha'; cantos?: number; opacidade?: number }

export type ValorDeAjuste = string | number | boolean;
/** Feito por uma função em R. O bloco guarda uma cópia dela: a da biblioteca pode mudar sem mexer no documento. */
export interface BlocoItem extends BlocoBase {
  tipo: 'item';
  /** Nome do item na biblioteca. */
  modelo: string; rotulo: string; r: string;
  /** Só os ajustes que a pessoa mudou. Os outros valem o que a função diz. */
  valores: Record<string, ValorDeAjuste>;
  /** Em milímetros, só em fluxo. Sem ela, 62% da largura. */
  alturaDoDesenho?: number;
}

export type Bloco = BlocoTexto | BlocoCodigo | BlocoTabela | BlocoImagem | BlocoElemento | BlocoForma | BlocoItem;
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
export interface ElementoHtml extends ElementoBase { tipo: 'html'; campos: string[]; exemplo: Record<string, string>; fontes?: FontesDosCampos; html: string; css: string }
export interface ElementoDeBloco extends ElementoBase { tipo: 'bloco'; bloco: Bloco }
/** O que a função desenhou no último teste. Só para a biblioteca: não entra no documento. Gráficos em `data:image`. */
export interface PreviaDaFuncao { partes: ParteDoItem[]; graficos: string[] }
/** Item feito com uma função em R. `conferir`: veio de fora, e a pessoa ainda não viu o código. */
export interface ElementoDeFuncao extends ElementoBase { tipo: 'funcao'; r: string; icone: string; conferir?: boolean; previa?: PreviaDaFuncao }
export type Elemento = ElementoHtml | ElementoDeBloco | ElementoDeFuncao;

/** Uma página guardada para usar em outros documentos. */
export interface ModeloDePagina {
  formato: 'rdarter/modelo-de-pagina'; versao: 1; nome: string; rotulo: string;
  papel: Pick<Pagina, 'tamanho' | 'orientacao'>; secao: Secao; fontes?: FonteDoProjeto[];
  /** Imagens e fontes que a página usa: caminho no projeto e conteúdo em base64. */
  arquivos?: Record<string, string>;
}

/** `sistema` acompanha o computador. */
export type TemaDoApp = 'claro' | 'escuro' | 'sistema';
export interface Configuracoes {
  versao: 2;
  /** Sem ele, vale `sistema`. */
  tema?: TemaDoApp;
  r: { caminho: string | null; idioma: string };
  execucao: { testarEnquantoEscrevo: boolean; esperaSegundos: number; tempoLimitePadrao: number };
  seguranca: { avisarProjetoDesconhecido: boolean; pastasConfiaveis: string[] };
  pastas: { projetos: string; elementos: string };
  recentes: string[];
  /** Agentes de IA podem ler, mudar, rodar e exportar os projetos das pastas confiáveis. Sem ele, não podem. */
  agentes?: boolean;
}

// Resultado do R (seção 9.3)
export interface MensagemDoR { mensagem: string; linha: number }
/** O que a função de um item devolveu, na ordem. `numericas`: colunas alinhadas à direita. */
export type ParteDoItem =
  | { tipo: 'texto'; paragrafos: string[] }
  | { tipo: 'tabela'; linhas: string[][]; numericas: boolean[] }
  | { tipo: 'html'; html: string; css: string };
export interface ResultadoDeBloco {
  status: 'ok' | 'erro' | 'tempo';
  saida: string[];
  /** Linha do código em que termina a expressão que gerou cada item de `saida`. */
  linhas?: number[];
  avisos: MensagemDoR[]; erros: MensagemDoR[];
  /** Endereços prontos para <img src>, no protocolo rdarter:. */
  graficos: string[];
  /** Só em item. O desenho fica em `graficos` e vem antes. */
  partes?: ParteDoItem[];
}
