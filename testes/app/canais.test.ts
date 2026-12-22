import { expect, it } from 'vitest';
import { validar, origemPermitida } from '../../app/validacao';
import { canais } from '../../app/canais';
import { projeto } from '../nucleo/base';
import { resolve } from 'node:path';

const pasta = resolve('exemplo');
it('somente o quadro principal no endereço inicial tem acesso', () => {
  const quadro = { url: 'file:///editor/index.html' };
  expect(origemPermitida(quadro, quadro, quadro.url)).toBe(true);
  expect(origemPermitida({ ...quadro }, quadro, quadro.url)).toBe(false);
  expect(origemPermitida(null, quadro, quadro.url)).toBe(false);
  expect(origemPermitida(quadro, quadro, 'file:///outro.html')).toBe(false);
});
it('valida argumentos e aridade em todos os canais', () => {
  for (const canal of canais) expect(validar(canal, [null,null,null,null,null])).toBe(false);
  expect(validar('projeto:listar', [])).toBe(true);
  expect(validar('projeto:salvar', [pasta, projeto(), 'marca'])).toBe(true);
  expect(validar('projeto:salvar', [pasta, projeto(), 'marca', 1])).toBe(false);
  expect(validar('r:testar', [{pedido:1, pasta, projeto:projeto()}])).toBe(true);
  expect(validar('r:testar', [{pedido:NaN, pasta, projeto:projeto()}])).toBe(false);
  expect(validar('pdf:gerar', [1,pasta,{}])).toBe(false);
  expect(validar('pdf:previa', [1,pasta,projeto(),{a:{graficos:['file:///etc/passwd']}}])).toBe(false);
  expect(validar('ambiente:instalar', ['qualquer'])).toBe(false);
  expect(validar('elemento:importar', [[{nome:'../x',dados:new Uint8Array()}]])).toBe(false);
});
