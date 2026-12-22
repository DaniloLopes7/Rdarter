import { it, expect } from 'vitest';
import { novoBloco, novoId, aplicarEstilo, textoDoHtml } from '../../nucleo/blocos';
import { projeto, codigo } from './base';
it('reserva ids usados e aplica recuo ao título', () => {
  expect(novoId(projeto(codigo('b1')), ['b2'])).toBe('b3');
  const b = aplicarEstilo(novoBloco('titulo', 'b3'), { tema: 'azul' });
  expect(b.estilo).toMatchObject({ tamanho: 21, negrito: true, recuo: 16 });
  expect(aplicarEstilo(b, { tema: 'branco' }).estilo?.recuo).toBe(0);
  expect(textoDoHtml('<p>A &amp; B</p>')).toBe('A & B');
});
it('tema substitui cores próprias e branco sem borda zera o recuo', () => {
  const azul = aplicarEstilo(
    { tipo: 'texto', id: 't', html: '', estilo: { fundo: '#111', cor: '#fff', recuo: 20 } },
    { tema: 'azul' },
  );
  expect(azul.estilo?.fundo).toBeUndefined();
  expect(azul.estilo?.cor).toBeUndefined();
  expect(aplicarEstilo(azul, { tema: 'branco' }).estilo?.recuo).toBe(0);
});
it('o nome de um grupo não vira id de bloco novo', () => {
  expect(novoId(projeto({ ...codigo('b1'), grupo: 'b2' }))).toBe('b3');
});
