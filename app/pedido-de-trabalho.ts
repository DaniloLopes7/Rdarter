import type { TipoDeArquivo } from '../nucleo/contrato';
import type { BlocoMedido, FolhaMedida } from '../nucleo/revisao';
import type { Projeto, ResultadoDeBloco } from '../nucleo/tipos';

// Fora de trabalho.ts porque o servidor também usa: no app instalado, o Node não acha o módulo electron.
/** O que o servidor dos agentes de IA pede ao Chromium: ele roda só com o Node, sem janela nem motor de página. */
export type Trabalho =
  | { tipo: 'limpar'; trechos: string[] }
  | { tipo: 'exportar'; pasta: string; formato: TipoDeArquivo; nome?: string; substituir?: boolean }
  /** `paginas`: números, a partir de 1. Sem eles, as primeiras `maximo`. */
  | { tipo: 'ver'; pasta: string; paginas?: number[]; maximo: number; dpi: number; /** Todas em uma imagem só. `vistas`: a digital das páginas que ficam de fora se não mudaram. */ juntas?: { vistas: Record<number, string> } }
  /** Um documento que não está em nenhuma pasta, como a amostra de um elemento. */
  | { tipo: 'ver-solto'; projeto: Projeto; resultados: Record<string, ResultadoDeBloco>; dpi: number };
export interface PedidoDeTrabalho { dados: string; documentos: string; trabalho: Trabalho }
export interface PaginasDesenhadas { total: number; paginas: { numero: number; arquivo: string }[]; /** O que a revisão usa. */ folhas?: FolhaMedida[]; medidas?: Record<string, BlocoMedido>; /** Um texto por página, que só muda quando o desenho dela muda. */ digitais?: string[]; /** Todas as páginas estão no mesmo arquivo, na ordem. */ juntas?: boolean }
export interface ArquivoExportado { arquivo: string; paginas: number; arquivos?: number }

export const DESLIGADO = 'Os agentes de IA estão desligados no RDarter. Peça para a pessoa ligar em Configurações, na seção Agentes de IA.';
