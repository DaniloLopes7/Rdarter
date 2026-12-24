// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { acharBloco, todosOsBlocos } from '../../nucleo/blocos';
import type { BlocoCodigo } from '../../nucleo/tipos';
import { novaCaixaDeCodigo, novoElemento, salvarElementoEmEdicao } from '../../editor/estado/acoes';
import { desfazer, mudarDocumento } from '../../editor/estado/documento';
import { usarInterface } from '../../editor/estado/interface';
import { mudarRascunho, usarRascunho } from '../../editor/estado/rascunho';
import { removerBlocos } from '../../nucleo/secoes';
import { preparar, projeto } from './base';

const codigo = () => todosOsBlocos(projeto()).find((b): b is BlocoCodigo => b.tipo === 'codigo')!;
const ler = (id: string) => acharBloco(projeto(), id)?.bloco as BlocoCodigo | undefined;
beforeEach(async () => { await preparar(); });

it('a caixa criada a partir de um código envolve esse código, sem inserir outro', async () => {
  const antes = codigo(), quantos = todosOsBlocos(projeto()).length;
  novaCaixaDeCodigo(antes.id);
  expect(usarInterface.getState().tela).toBe('criar-elemento');
  mudarRascunho({ rotulo: 'Terminal' });
  await salvarElementoEmEdicao(true);
  expect(usarInterface.getState()).toMatchObject({ tela: 'montar', selecao: [antes.id] });
  expect(todosOsBlocos(projeto())).toHaveLength(quantos);
  expect(ler(antes.id)).toMatchObject({ r: antes.r, caixa: { modelo: 'terminal' } });
  expect(ler(antes.id)!.aparencia).toBeUndefined();
  desfazer();
  expect(ler(antes.id)).toEqual(antes);
});
it('se o código sumiu, ou se a peça Código R saiu, o elemento entra como um bloco novo', async () => {
  const { id } = codigo();
  novaCaixaDeCodigo(id);
  mudarRascunho({ rotulo: 'Sem código', html: '<div class="a">{{titulo}}</div>', css: '.a { color: #111111 }' });
  const quantos = todosOsBlocos(projeto()).length;
  await salvarElementoEmEdicao(true);
  expect(todosOsBlocos(projeto())).toHaveLength(quantos + 1);
  expect(ler(id)!.caixa).toBeUndefined();

  novaCaixaDeCodigo(id);
  mudarDocumento(p => removerBlocos(p, [id]));
  const depois = todosOsBlocos(projeto()).length;
  await salvarElementoEmEdicao(true);
  expect(todosOsBlocos(projeto())).toHaveLength(depois + 1);
});
it('um elemento começado do zero não herda o código de antes', () => {
  novaCaixaDeCodigo(codigo().id);
  novoElemento();
  expect(usarRascunho.getState().codigo).toBeNull();
});
