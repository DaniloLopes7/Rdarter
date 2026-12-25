import type { Projeto } from './tipos';

const CAMINHO = /^imagens\/app-([a-z0-9]+(?:-[a-z0-9]+)*)\.jpg$/;
/** Caminho, dentro da pasta do documento, de uma imagem que vem com o app. */
export const imagemDoApp = (nome: string) => `imagens/app-${nome}.jpg`;
export interface ImagemDoApp { /** A descrição que vai no PDF, e o que uma IA lê para escolher. */ mostra: string; tom: 'clara' | 'escura'; /** Só nas que têm cor forte, em graus. */ matiz?: number }
export const IMAGENS_DO_APP: Record<string, ImagemDoApp> = {
  'aneis-claros': { mostra: 'Escultura abstrata de anéis claros', tom: 'clara' },
  'aneis-escuros': { mostra: 'Escultura abstrata de anéis escuros', tom: 'escura' },
  'aros-laranja': { mostra: 'Aros laranja encaixados, girando', tom: 'clara', matiz: 60 },
  'costa-terra': { mostra: 'Farol sobre as pedras da costa, em tons de terra', tom: 'clara', matiz: 60 },
  'cristal-lilas': { mostra: 'Cristal lilás com reflexos', tom: 'clara', matiz: 300 },
  'cubos-menta': { mostra: 'Cubos verde-menta empilhados', tom: 'clara', matiz: 165 },
  'discos-gelo': { mostra: 'Esfera abstrata feita de discos metálicos', tom: 'escura' },
  'engrenagem-azul': { mostra: 'Engrenagem azul com cubo de aço', tom: 'escura', matiz: 265 },
  'escada-caracol': { mostra: 'Escada em caracol vista de baixo', tom: 'escura' },
  'escada-triangulo': { mostra: 'Escada triangular vista de baixo', tom: 'escura' },
  'esfera-branca': { mostra: 'Esfera branca sobre fundo branco', tom: 'clara' },
  'esferas-azuis': { mostra: 'Esferas azuis, brancas e pretas flutuando', tom: 'clara', matiz: 240 },
  'esferas-escuras': { mostra: 'Esferas escuras e brilhantes', tom: 'escura' },
  'fachada-curva': { mostra: 'Dois volumes curvos de metal contra o céu', tom: 'clara' },
  'fachada-vidro': { mostra: 'Fachada curva de vidro vista de baixo', tom: 'clara' },
  'fita-lima': { mostra: 'Fita verde torcida em camadas', tom: 'escura', matiz: 120 },
  'formas-rosa': { mostra: 'Formas cor-de-rosa macias e arredondadas', tom: 'clara', matiz: 355 },
  'garagem-coluna': { mostra: 'Silhueta de uma pessoa encostada em uma coluna de garagem', tom: 'escura' },
  'garagem-seta': { mostra: 'Pessoa de capuz ao lado de uma seta laranja na parede de uma garagem', tom: 'clara', matiz: 55 },
  'lajes-detalhe': { mostra: 'Quina de duas lajes de concreto com escoras', tom: 'clara' },
  'lajes-obra': { mostra: 'Prédio de concreto em construção, com escoras entre as lajes', tom: 'clara' },
  'luz-janela': { mostra: 'Luz de uma janela na parede, com sombra de folhas', tom: 'clara', matiz: 70 },
  'no-vermelho': { mostra: 'Nó vermelho brilhante sobre fundo escuro', tom: 'escura', matiz: 25 },
  'ondas-gelo': { mostra: 'Ondas abstratas em tons de gelo', tom: 'clara', matiz: 235 },
  'ondas-marinho': { mostra: 'Ondas azuis em camadas', tom: 'escura', matiz: 260 },
  'pratos-menta': { mostra: 'Pilha de discos brancos e verdes em espiral', tom: 'clara', matiz: 165 },
  'torre-varandas': { mostra: 'Torre com varandas redondas contra o céu escuro', tom: 'escura' },
  'varandas-onda': { mostra: 'Varandas onduladas de um prédio', tom: 'escura' },
  'vidro-verde': { mostra: 'Vidro canelado com luz verde', tom: 'escura', matiz: 155 },
};
/** Nomes das imagens do app que o documento usa, sem repetir. */
export const imagensDoApp = (p: Projeto): string[] =>
  [...new Set(p.secoes.flatMap((s) => s.blocos.flatMap((b) => (b.tipo === 'imagem' ? (CAMINHO.exec(b.arquivo)?.[1] ?? []) : []))))];
