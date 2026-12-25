import { MODELOS } from '../../nucleo/modelos';

// O Vite fornece apenas os endereços. O cartão visível cria a tag img.
const urls = import.meta.glob<string>('./capas/*.webp', { eager: true, query: '?url', import: 'default' });
/** A capa é a primeira página do PDF de verdade, feita por ferramentas/gerar-capas.mjs. “Em branco” não tem. */
export const modelosProntos = MODELOS.map((m) => ({ ...m, capa: urls[`./capas/${m.chave}.webp`] }));
