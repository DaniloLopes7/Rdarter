// Contrato entre a janela e o processo principal (seção 8.3). app/ponte.ts expõe window.rdarter com este tipo.
import type { Conexao } from './agentes';
import type { BlocoItem, Configuracoes, Elemento, FonteDoProjeto, ModeloDePagina, Projeto, ResultadoDeBloco } from './tipos';

/** Falha prevista: a janela mostra `mensagem`, em português; `detalhes` vai em "Ver detalhes". */
export type Resposta<T> = { ok: true; valor: T } | { ok: false; mensagem: string; detalhes?: string; codigo?: 'conflito' | 'nao-e-projeto' | 'nao-confiavel' | 'cancelado' | 'existe' };

/** `pasta` é o caminho absoluto da pasta do projeto e serve de chave. */
export interface ResumoDeProjeto {
  pasta: string; titulo: string; paginas: number; blocosR: number; erros: number; testado: boolean;
  /** ISO 8601 */ editadoEm: string; projeto: Projeto; resultados: Record<string, ResultadoDeBloco>;
}
export interface ProjetoAberto { pasta: string; projeto: Projeto; resultados: Record<string, ResultadoDeBloco>; semRodar: boolean; avisos: string[]; marca: string }
export type EscolhaDeAbertura = 'perguntar' | 'confiar' | 'sem-rodar';
export type TentativaDeAbrir =
  | { situacao: 'aberto'; aberto: ProjetoAberto }
  | { situacao: 'precisa-confirmar'; arquivo: string; titulo: string; blocosR: number };

export type SituacaoDoR = { estado: 'pronto' | 'ocupado' | 'ausente' | 'reiniciando'; versao?: string };
export interface PedidoDeTeste {
  pedido: number; pasta: string; projeto: Projeto;
  /** Sem ele, roda tudo com o ambiente limpo. Com ele, roda deste bloco em diante. */
  desde?: string;
  /** Só estes itens, que não mudam o ambiente dos outros blocos. Vale no lugar de `desde`. */
  so?: string[];
}
export type EventoDeResultado =
  | { tipo: 'bloco'; pedido: number; id: string; resultado: ResultadoDeBloco }
  | { tipo: 'fim'; pedido: number; cancelado: boolean; falha?: string };

export type EtapaDoPdf = 1 | 2 | 3 | 4;
export const TIPOS_DE_ARQUIVO = ['pdf', 'docx', 'html', 'png', 'qmd'] as const;
export type TipoDeArquivo = (typeof TIPOS_DE_ARQUIVO)[number];
/** `nome` vem sem a extensão. A pasta precisa ser a sugerida pelo app ou uma escolhida na janela do sistema. */
export interface DestinoDoArquivo { pasta: string; nome: string; tipo: TipoDeArquivo; /** A pessoa confirmou a troca do arquivo que já existe. */ substituir?: boolean }
export interface SugestaoDeDestino { pasta: string; pastaCurta: string; nome: string }
export type EventoDoPdf =
  | { tipo: 'etapa'; pedido: number; etapa: EtapaDoPdf }
  | { tipo: 'erro'; pedido: number; etapa: EtapaDoPdf; bloco?: string; mensagem: string; detalhes?: string }
  | { tipo: 'pronto'; pedido: number; arquivo: string; nome: string; paginas: number; pastaCurta: string; /** Quantos arquivos saíram: uma imagem por página. */ arquivos?: number }
  | { tipo: 'cancelado'; pedido: number };

export interface Pacote { nome: string; versao: string | null; funcao: string }
export interface Ambiente {
  r: { caminho: string; versao: string } | null; pacotes: Pacote[]; pandoc: { caminho: string; versao: string } | null;
  sessaoOk: boolean; completo: boolean; versaoDoApp: string;
}
export type EventoDeInstalacao =
  | { tipo: 'andamento'; passo: 'r' | 'pacotes' | 'sessao'; texto: string; /** 0 a 1; null se não dá para medir */ fracao: number | null }
  | { tipo: 'fim'; passo: 'r' | 'pacotes' | 'sessao'; ok: boolean; mensagem?: string; comando?: string; detalhes?: string };

export interface ArquivoSolto { nome: string; dados: Uint8Array }
export interface ResultadoDeImportacao { importados: Elemento[]; falhas: { arquivo: string; motivo: string }[] }

export type Parar = () => void;

export interface PonteRDarter {
  projeto: {
    listar(): Promise<Resposta<ResumoDeProjeto[]>>;
    abrir(pasta: string): Promise<Resposta<TentativaDeAbrir>>;
    /** A marca do arquivo agora. Diferente da última leitura, outro programa mudou o projeto. */
    marca(pasta: string): Promise<Resposta<string>>;
    /** Abre a escolha de arquivo do sistema. */
    escolherArquivo(): Promise<Resposta<TentativaDeAbrir>>;
    abrirArquivo(arquivo: string, escolha: EscolhaDeAbertura): Promise<Resposta<TentativaDeAbrir>>;
    criar(projeto: Projeto): Promise<Resposta<ProjetoAberto>>;
    /** `marca` é a da última leitura ou gravação; se o disco mudou por fora, devolve codigo 'conflito'. */
    salvar(pasta: string, projeto: Projeto, marca: string, forcar?: boolean): Promise<Resposta<{ marca: string; pasta: string }>>;
    duplicar(pasta: string): Promise<Resposta<ResumoDeProjeto>>;
    /** Manda para a lixeira. A janela só chama depois que o prazo do Desfazer passa. */
    excluir(pasta: string): Promise<Resposta<null>>;
    importarImagem(pasta: string, arquivo?: ArquivoSolto): Promise<Resposta<{ arquivo: string } | null>>;
    /** Copia o arquivo para a pasta do projeto. Quem chama anota a fonte em `Projeto.fontes`. */
    importarFonte(pasta: string, arquivo?: ArquivoSolto): Promise<Resposta<FonteDoProjeto | null>>;
  };
  elemento: {
    listar(): Promise<Resposta<Elemento[]>>;
    salvar(elemento: Elemento): Promise<Resposta<Elemento>>;
    excluir(nome: string): Promise<Resposta<null>>;
    importar(arquivos?: ArquivoSolto[]): Promise<Resposta<ResultadoDeImportacao>>;
    abrirPasta(): Promise<Resposta<null>>;
    /** Grava um item em R em um arquivo .R, no lugar que a pessoa escolher. `null`: ela desistiu. */
    exportar(nome: string): Promise<Resposta<{ arquivo: string } | null>>;
  };
  /** Páginas guardadas pela pessoa. */
  modelo: {
    listar(): Promise<Resposta<ModeloDePagina[]>>;
    /** Junta ao modelo as imagens e as fontes que a página usa. */
    salvar(pasta: string, modelo: ModeloDePagina): Promise<Resposta<ModeloDePagina>>;
    /** Copia as imagens e as fontes para o projeto e devolve a página, pronta para inserir. */
    usar(pasta: string, nome: string): Promise<Resposta<ModeloDePagina>>;
    excluir(nome: string): Promise<Resposta<null>>;
  };
  r: {
    situacao(): Promise<SituacaoDoR>;
    testar(pedido: PedidoDeTeste): Promise<Resposta<null>>;
    cancelar(): Promise<Resposta<null>>;
    /** Roda uma função fora de qualquer documento, na tela Criar elemento, em Função em R. Um pedido novo cancela o anterior. */
    experimentar(item: BlocoItem): Promise<Resposta<ResultadoDeBloco>>;
    aoMudarSituacao(f: (s: SituacaoDoR) => void): Parar;
    aoReceberResultado(f: (e: EventoDeResultado) => void): Parar;
  };
  pdf: {
    /** Sem `destino`, grava o PDF no lugar de sempre. Responde com codigo 'existe' antes de trocar um arquivo. */
    gerar(pedido: number, pasta: string, projeto: Projeto, destino?: DestinoDoArquivo): Promise<Resposta<null>>;
    /** Pasta e nome que a janela mostra primeiro. */
    destino(pasta: string, projeto: Projeto): Promise<Resposta<SugestaoDeDestino>>;
    escolherPasta(atual: string): Promise<Resposta<Pick<SugestaoDeDestino, 'pasta' | 'pastaCurta'> | null>>;
    /** Prévia: PDF feito com os últimos resultados, sem rodar o R. */
    previa(pedido: number, pasta: string, projeto: Projeto, resultados: Record<string, ResultadoDeBloco>): Promise<Resposta<Uint8Array>>;
    cancelar(): Promise<Resposta<null>>;
    abrir(arquivo: string): Promise<Resposta<null>>;
    mostrarNaPasta(arquivo: string): Promise<Resposta<null>>;
    aoAvancar(f: (e: EventoDoPdf) => void): Parar;
  };
  ambiente: {
    verificar(): Promise<Ambiente>;
    instalar(passo: 'r' | 'pacotes'): Promise<Resposta<null>>;
    escolherR(): Promise<Resposta<Ambiente | null>>;
    aoInstalar(f: (e: EventoDeInstalacao) => void): Parar;
  };
  configuracoes: {
    ler(): Promise<Configuracoes>;
    salvar(c: Configuracoes): Promise<Resposta<Configuracoes>>;
    escolherPasta(qual: 'projetos' | 'elementos'): Promise<Resposta<Configuracoes | null>>;
    /** O comando que um agente de IA usa para chegar ao RDarter. */
    conexao(): Promise<Conexao>;
  };
  /** O processo principal pede para gravar tudo antes de fechar; responda chamando `pronto`. */
  aoFechar(f: (pronto: () => void) => void): Parar;
}
/** Imagens do projeto e gráficos chegam à janela por este protocolo, restrito à pasta do projeto. */
/** Fim do endereço de um desenho que o app antigo gravou em um formato lento. A janela pede um novo ao R quando pode, e mostra este enquanto isso. */
export const MARCA_DE_PESADO = '&pesado';
export const enderecoDeArquivo = (pasta: string, relativo: string) => `rdarter://projeto/${encodeURIComponent(pasta)}/${relativo.split('/').map(encodeURIComponent).join('/')}`;
