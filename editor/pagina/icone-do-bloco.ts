import type { Bloco } from '../../nucleo/tipos';
import type { NomeDeIcone } from '../comum/Icone';

export const NOMES_DOS_BLOCOS = { texto: 'Texto', codigo: 'Código R', tabela: 'Tabela', imagem: 'Imagem', elemento: 'Elemento', forma: 'Forma', item: 'Item em R' } as const satisfies Record<Bloco['tipo'], string>;
export const NOMES_DAS_FORMAS = { retangulo: 'Retângulo', oval: 'Oval', linha: 'Linha' } as const;
export const iconeDoBloco = (b: Bloco): NomeDeIcone => b.tipo === 'forma' ? b.forma : b.tipo;
/** Na Estrutura, o texto em negrito aparece como título. */
export const ehTitulo = (b: Bloco) => b.tipo === 'texto' && !!b.estilo?.negrito;
