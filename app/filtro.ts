import { criarLimpador, separarHtml } from '../nucleo/elemento';

export const limpar = (trechos: string[]) => trechos.map(criarLimpador(window));
export const separar = (texto: string) => separarHtml(texto, window);
