import { criarLimpador } from '../../nucleo/elemento';

let limpador: ((html: string) => string) | undefined;
/** Um limpador só para a janela inteira. Criado no primeiro uso. */
export const limparHtml = (html: string): string => (limpador ??= criarLimpador(window))(html);
