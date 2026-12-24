import { camposDoHtml, elementoParaBloco } from './elemento';
import type { Bloco, Elemento } from './tipos';

const RESERVADAS = new Set(['if', 'else', 'repeat', 'while', 'function', 'for', 'in', 'next', 'break', 'TRUE', 'FALSE', 'NULL', 'Inf', 'NaN', 'NA', 'NA_integer_', 'NA_real_', 'NA_character_', 'NA_complex_']);

/** O valor de um campo de código entra só como nome de variável do R, nunca como código livre (seção 6.2). */
export const nomeDeVariavel = (t: string) => /^(?:\p{L}|\.(?![\d.]))[\p{L}\d._]*$/u.test(t) && !/^\.+$/.test(t) && !RESERVADAS.has(t);

export const camposDoCodigo = (e: Elemento): string[] => e.tipo === 'bloco' && e.bloco.tipo === 'codigo' ? camposDoHtml(e.bloco.r) : [];

export function preencherCodigo(r: string, valores: Readonly<Record<string, string>>): string {
  return r.replace(/\{\{\s*([\p{L}\d_]+)\s*\}\}/gu, (_, nome: string) => {
    const valor = Object.hasOwn(valores, nome) ? valores[nome]! : '';
    if (!nomeDeVariavel(valor)) throw new Error(`“${valor}” não é um nome de variável do R.`);
    return valor;
  });
}

/** Bloco pronto para inserir. O documento guarda o código já preenchido, e não os campos. */
export function elementoPreenchido(e: Elemento, id: string, valores: Readonly<Record<string, string>>): Bloco {
  const b = elementoParaBloco(e, id);
  return e.tipo === 'bloco' && b.tipo === 'codigo' ? { ...b, r: preencherCodigo(b.r, valores) } : b;
}
