import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// O CSS de uma tela fica na janela depois que a pessoa sai dela. Nome repetido desmonta a outra tela só depois da visita.
// componentes.css fica de fora: está sempre carregado, e uma tela pode completar um componente comum.
test('nenhuma classe é definida no estilo de duas telas', () => {
  const donos = new Map<string, Set<string>>();
  for (const arquivo of globSync('editor/**/*.css')) {
    if (arquivo.endsWith('componentes.css')) continue;
    for (const [, classe] of readFileSync(arquivo, 'utf8').matchAll(/^(\.rd-[\w-]+)\s*\{/gm)) donos.set(classe!, (donos.get(classe!) ?? new Set()).add(arquivo));
  }
  expect([...donos].filter(([, a]) => a.size > 1).map(([c, a]) => `${c}: ${[...a].join(', ')}`)).toEqual([]);
});
