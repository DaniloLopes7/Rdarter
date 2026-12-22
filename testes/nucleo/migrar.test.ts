import { it, expect } from 'vitest';
import { migrarProjeto } from '../../nucleo/migrar';
it('migra sem alterar o original', () => {
  const x = {
    titulo: 'Oi',
    pagina: { margens: '20mm 18mm' },
    blocos: [
      { id: 'a', tipo: 'codigo', r: '1', estilo: { background: 'red', padding: '12px' } },
      { tipo: 'quebra' },
    ],
  };
  const original = structuredClone(x);
  expect(migrarProjeto(x)).toMatchObject({
    migrou: true,
    projeto: {
      versao: 2,
      pagina: { margemLateral: 18 },
      secoes: [
        { blocos: [{ executar: true, tempoLimite: 10, estilo: { fundo: 'red', recuo: 12 } }] },
        { blocos: [] },
      ],
    },
  });
  expect(x).toEqual(original);
});
it('aceita versão 2 plana, copia elemento e preserva projetos já migrados', () => {
  const x = { versao: 2, blocos: [{ tipo: 'elemento', id: 'b1', modelo: 'm', campos: {} }] };
  const r = migrarProjeto(x, [
    {
      formato: 'rdarter/elemento',
      versao: 2,
      tipo: 'html',
      nome: 'm',
      rotulo: 'M',
      html: 'oi',
      css: '',
      campos: [],
      exemplo: {},
    },
  ]);
  expect(r.projeto).toMatchObject({ secoes: [{ blocos: [{ copia: { html: 'oi' } }] }] });
  expect(migrarProjeto(r.projeto)).toEqual({ projeto: r.projeto, migrou: false });
});
