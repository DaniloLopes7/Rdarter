import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const pacote = JSON.parse(readFileSync('package.json', 'utf8')) as { license: string; dependencies: Record<string, string> };

it('o instalador leva a licença do app, a do Pandoc e a de cada biblioteca', () => {
  const texto = execFileSync(process.execPath, ['ferramentas/gerar-licencas.mjs'], { encoding: 'utf8', maxBuffer: 1e7 });
  expect(pacote.license).toBe('MIT');
  expect(texto).toContain(readFileSync('LICENSE', 'utf8').trim());
  for (const nome of Object.keys(pacote.dependencies)) expect(texto).toMatch(new RegExp(`^${nome} \\d`, 'm'));
  // O endereço do código-fonte acompanha a versão do Pandoc que vai no instalador.
  const versao = readFileSync('ferramentas/conferir-pandoc.mjs', 'utf8').match(/Pandoc (\d[\d.]*\d),/)![1]!;
  expect(texto).toContain(`https://github.com/jgm/pandoc/archive/refs/tags/${versao}.tar.gz`);
  expect(readFileSync('electron-builder.yml', 'utf8')).toContain('from: dist/LICENCAS.txt');
});
