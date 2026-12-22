type Parte = { texto: string; tipo: 'n' | 't' | 'a' | 'c' | null };
export function colorirR(linha: string): Parte[] {
  const partes: Parte[] = [];
  const padrao =
    /(#.*)|("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(<-)|(?<![\w.])((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?L?)/gi;
  let inicio = 0;
  for (const m of linha.matchAll(padrao)) {
    if (m.index > inicio) partes.push({ texto: linha.slice(inicio, m.index), tipo: null });
    partes.push({ texto: m[0], tipo: m[1] ? 'c' : m[2] ? 't' : m[3] ? 'a' : 'n' });
    inicio = m.index + m[0].length;
  }
  if (inicio < linha.length) partes.push({ texto: linha.slice(inicio), tipo: null });
  return partes;
}
