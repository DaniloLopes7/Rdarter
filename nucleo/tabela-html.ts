import { escapar } from './elemento';

/** A primeira linha é o cabeçalho. O CSS usa `--colunas` para o vão entre elas. */
export function tabelaEmHtml(linhas: readonly string[][], alinhamentos: readonly (string | undefined)[] = []) {
  const colunas = Math.max(1, ...linhas.map((l) => l.length));
  const [cabecalho = '', ...corpo] = linhas.map((linha, i) => {
    const tag = i ? 'td' : 'th';
    return '<tr>' + Array.from({ length: colunas }, (_, j) => `<${tag}${alinhamentos[j] ? ` style="text-align: ${alinhamentos[j]}"` : ''}>${escapar(linha[j] ?? '')}</${tag}>`).join('') + '</tr>';
  });
  return `<table style="--colunas: ${colunas}"><thead>${cabecalho}</thead><tbody>${corpo.join('')}</tbody></table>`;
}
