import tracos from '../icones.json';
import type { NomeDeIcone } from '../comum/Icone';

/** Os que a pessoa pode dar a um item, com o nome lido em voz alta. */
export const ICONES_DE_ITEM = [
  ['item', 'Bloco'], ['planta', 'Planta'], ['grafico', 'Gráfico'], ['tabela', 'Tabela'], ['texto', 'Texto'], ['forma', 'Formas'], ['imagem', 'Imagem'], ['etiqueta', 'Etiqueta'],
  ['lista', 'Lista'], ['numerada', 'Lista numerada'], ['divisoria', 'Divisória'], ['modelo', 'Folha'], ['data', 'Calendário'], ['certo', 'Certo'], ['aviso', 'Atenção'], ['link', 'Ligação'],
] as const satisfies readonly (readonly [NomeDeIcone, string])[];

/** Um item de outra pessoa pode pedir um ícone que esta versão não tem. */
export const iconeDoItem = (nome: string | undefined): NomeDeIcone => nome && Object.hasOwn(tracos, nome) ? nome as NomeDeIcone : 'item';
