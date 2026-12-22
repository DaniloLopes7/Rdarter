import { it, expect } from 'vitest';
import { paginaCss } from '../../nucleo/pagina-css';
import { pagina, projeto } from './base';
it('rodapé e página inteira', () => {
  const css = paginaCss(pagina, projeto().titulo, 'hoje');
  for (const t of ['277mm', '297mm', 'counter(page)', '@page inteira', 'ç😀', '\\"'])
    expect(css).toContain(t);
});
it('codifica tabulação como escape CSS e impede fechar o estilo', () => {
  const css = paginaCss(pagina, 'A\tB</style>', '');
  expect(css).not.toContain('</style>');
  expect(css).toContain('A\\9 B');
});
