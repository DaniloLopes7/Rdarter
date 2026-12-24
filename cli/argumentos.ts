import { resolve } from 'node:path';
export function argumentos([comando, arquivo, saida, ...resto]:string[]) {
  if (!arquivo || resto.length || !/\.json$/i.test(arquivo) ||
      (comando !== 'pdf' && comando !== 'testar') ||
      (saida !== undefined && (comando !== 'pdf' || !/\.pdf$/i.test(saida))))
    throw Error('Use rdarter testar projeto.json, rdarter pdf projeto.json [saida.pdf] ou rdarter mcp.');
  return { comando, arquivo:resolve(arquivo), saida:saida && resolve(saida) };
}
