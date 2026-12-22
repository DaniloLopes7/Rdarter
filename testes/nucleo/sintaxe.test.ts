import { it, expect } from 'vitest';
import { colorirR } from '../../nucleo/sintaxe';
it('preserva a linha e distingue comentário de texto', () => {
  const linha = 'x <- c(2.1, "#") # fim';
  const partes = colorirR(linha);
  expect(partes.map((p) => p.texto).join('')).toBe(linha);
  expect(partes.map((p) => p.tipo).filter(Boolean)).toEqual(['a', 'n', 't', 'c']);
});
