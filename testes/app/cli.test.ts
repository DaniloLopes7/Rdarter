import { expect, it } from 'vitest';
import { argumentos } from '../../cli/argumentos';
import { resolve } from 'node:path';
it('comandos com caminhos absolutos e saída opcional', () => {
  expect(argumentos(['pdf','projeto.json','a b.pdf'])).toEqual({comando:'pdf', arquivo:resolve('projeto.json'), saida:resolve('a b.pdf')});
  expect(argumentos(['testar','projeto.json']).comando).toBe('testar');
  expect(() => argumentos(['testar','a','b'])).toThrow();
  expect(() => argumentos(['pdf','a.json','a.json'])).toThrow();
});
