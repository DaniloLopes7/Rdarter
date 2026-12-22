type Parte = { texto: string; tipo: 'n' | 't' | 'a' | 'c' | 'f' | 'g' | null };
/** `completo` separa também o nome das funções (f) e o dos argumentos (g), usados no cartão. */
export function colorirR(linha: string, completo = false): Parte[] {
  const partes: Parte[] = [];
  const padrao =
    /(#.*)|("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(<-)|(?<![\w.])((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?L?)/gi;
  const solto = (texto: string): Parte[] =>
    !completo ? [{ texto, tipo: null }] : texto.split(/([\p{L}.][\p{L}\d._]*(?=\s*\()|[\p{L}.][\p{L}\d._]*(?=\s*=(?!=)))/u).flatMap((t, i, todos): Parte[] =>
      !t ? [] : [{ texto: t, tipo: i % 2 ? (/^\s*\(/.test(todos[i + 1] ?? '') ? 'f' : 'g') : null }]);
  let inicio = 0;
  for (const m of linha.matchAll(padrao)) {
    if (m.index > inicio) partes.push(...solto(linha.slice(inicio, m.index)));
    partes.push({ texto: m[0], tipo: m[1] ? 'c' : m[2] ? 't' : m[3] ? 'a' : 'n' });
    inicio = m.index + m[0].length;
  }
  if (inicio < linha.length) partes.push(...solto(linha.slice(inicio)));
  return partes;
}
