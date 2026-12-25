import { it, expect } from 'vitest';
import { GRUPOS_DE_MODELOS, MODELOS, ELEMENTOS_DO_APP, EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import { validarProjeto, validarElemento } from '../../nucleo/validar';
import indice from '../../editor/projetos/capas/indice.json';
import { resumoDaCapa } from '../../nucleo/modelos/resumo-da-capa';
import { readdirSync, statSync } from 'node:fs';

it('modelos independentes e exemplos válidos', () => {
  expect(MODELOS).toHaveLength(41);
  expect(GRUPOS_DE_MODELOS.map((g) => MODELOS.filter((m) => m.grupo === g).length)).toEqual([13, 17, 11]);
  expect(ELEMENTOS_DO_APP).toHaveLength(5);
  for (const e of ELEMENTOS_DO_APP) expect(validarElemento(e).ok).toBe(true);
  for (const p of [...MODELOS.map((m) => m.criar()), EXEMPLO_PAINEL, EXEMPLO_RELATORIO])
    expect(validarProjeto(p).ok).toBe(true);
  expect(EXEMPLO_PAINEL.secoes[0]?.blocos.find((b) => b.id === 'd9')?.moldura).toMatchObject({
    x: 18,
    y: 113,
    largura: 112,
    altura: 78,
  });
});
it('“Em branco” é uma folha vazia, sem título nem rodapé', () => {
  const p = MODELOS.find((m) => m.chave === 'branco')!.criar();
  expect(p.secoes).toEqual([{ id: 'q0', modo: 'fluxo', blocos: [] }]);
  expect(Object.values(p.pagina.rodape)).toEqual([false, false, false]);
});
it('cada criação isola página, estilos e cópias', () => {
  const modelo = MODELOS.find((m) => m.chave === 'proposta')!;
  const a = modelo.criar(),
    b = modelo.criar();
  a.pagina.rodape.numero = false;
  const peca = a.secoes[0]!.blocos.find((b) => b.tipo === 'elemento')!;
  if (peca.tipo === 'elemento') peca.copia!.html = 'alterado';
  expect(b).toEqual(modelo.criar());
  expect(a).not.toEqual(b);
});
it('nos exemplos, a coluna Vendas fica à direita, como na tela', () => {
  for (const p of [EXEMPLO_RELATORIO, EXEMPLO_PAINEL]) {
    const tabelas = p.secoes.flatMap((s) => s.blocos).filter((b) => b.tipo === 'tabela');
    expect(tabelas.map((b) => b.alinhamentos)).toEqual([['left', 'right', 'left']]);
  }
});

it('cada modelo tem a capa da primeira página de hoje', () => {
  const pasta = 'editor/projetos/capas/', novos = MODELOS.filter((m) => m.chave !== 'branco');
  // Se falhar: npm run build e node ferramentas/gerar-capas.mjs.
  expect(indice).toEqual(Object.fromEntries(novos.map((m) => [m.chave, resumoDaCapa(m.criar())])));
  const arquivos = readdirSync(pasta).filter((n) => n.endsWith('.webp'));
  expect(arquivos.sort()).toEqual(novos.map((m) => m.chave + '.webp').sort());
  const pesos = arquivos.map((n) => statSync(pasta + n).size);
  expect(Math.max(...pesos)).toBeLessThanOrEqual(60_000);
  expect(pesos.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(1_000_000);
});
