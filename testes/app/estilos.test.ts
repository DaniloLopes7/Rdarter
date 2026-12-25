import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const RAIZ = join(import.meta.dirname, '../..');
it.each([['estilos/documento.css', '.moldura:not(.fixa)'], ['editor/livre/livre.css', '.rd-moldura:not(.rd-moldura--fixa)']])('um título apertado não perde a cedilha nem o acento: %s', async (arquivo, regra) => {
  expect(await readFile(join(RAIZ, arquivo), 'utf8')).toContain(`${regra} { overflow: clip; overflow-clip-margin: 48px; }`);
});
