import { it, expect } from 'vitest';
import { validarProjeto } from '../../nucleo/validar';
import { EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import { projetoParaHtml, projetoParaQmd } from '../../nucleo/json-para-qmd';
import { migrarProjeto } from '../../nucleo/migrar';
import { projeto, codigo, sorteio } from './base';
it('recusa dados inválidos sem lançar', () => {
  for (const x of [
    null,
    {},
    projeto(codigo('a'), codigo('a')),
    projeto(codigo('A!')),
    projeto({ tipo: 'imagem', arquivo: '../fora', id: 'i' }),
  ])
    expect(validarProjeto(x).ok).toBe(false);
});
it('repara moldura ausente e descarta forma no fluxo', () => {
  const p = projeto({ id: 'b', tipo: 'texto', html: 'oi' });
  p.secoes.push({
    id: 's2',
    modo: 'fluxo',
    blocos: [{ tipo: 'forma', id: 'f', forma: 'linha' }, codigo('c')],
  });
  const r = validarProjeto(p);
  expect(r).toMatchObject({
    ok: true,
    projeto: { secoes: [{ blocos: [{ moldura: { largura: 90 } }] }, { blocos: [{ id: 'c' }] }] },
  });
  if (r.ok) {
    expect(r.avisos.length).toBeGreaterThan(0);
    expect(r.projeto.secoes[1]!.blocos[0]?.moldura).toBeUndefined();
  }
});
it('recusa medidas com precisão maior que um décimo e aponta o bloco', () => {
  const b = codigo('b1');
  b.moldura!.x = 18.125;
  expect(validarProjeto(projeto(b))).toMatchObject({ ok: false, bloco: 'b1' });
});
it('a borda vai até 40 px, como o recuo', () => {
  const com = (borda: unknown) => validarProjeto(projeto({ tipo: 'texto', id: 't', html: '<p>x</p>', moldura: { x: 1, y: 1, largura: 30, altura: 20, alturaAutomatica: false }, estilo: { borda } } as Parameters<typeof projeto>[0])).ok;
  expect([true, false, 0, 1, 1.5, 2, 4, 40].map(com)).not.toContain(false);
  expect([41, 5000, -1].map(com)).toEqual([false, false, false]);
});
it('arquivo estragado nunca lança, e o que passa vira documento', () => {
  const r = sorteio(5), LIXO: unknown[] = [null, true, 0, -1, 1.25, 1e308, '', 'x', '../a', '__proto__', '<b>', [], {}, [null], [[1]], { id: 'b1' }, { tipo: 'texto' }];
  const de = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)]!;
  let validos = 0;
  for (let i = 0; i < 4000; i++) {
    const p = JSON.parse(JSON.stringify(i % 2 ? EXEMPLO_PAINEL : EXEMPLO_RELATORIO)) as Record<string, unknown>;
    let alvo = p;
    for (;;) {
      const chave = de(Object.keys(alvo)), filho = alvo[chave];
      if (typeof filho === 'object' && filho !== null && Object.keys(filho).length && r() < 0.8) { alvo = filho as Record<string, unknown>; continue; }
      if (r() < 0.3) { if (Array.isArray(alvo)) alvo.splice(Number(chave), 1); else delete alvo[chave]; } else alvo[chave] = structuredClone(de(LIXO));
      break;
    }
    const m = migrarProjeto(p), v = validarProjeto(m.projeto);
    if (!v.ok) { expect(v.mensagem).toMatch(/\.$|: /); continue; }
    validos++;
    expect(validarProjeto(JSON.parse(JSON.stringify(v.projeto)))).toMatchObject({ ok: true, avisos: [] });
    expect(projetoParaQmd(v.projeto, {})).not.toMatch(/undefined|NaN|Infinity|\[object/);
    expect(projetoParaHtml(v.projeto, {}, {}, t => t)).not.toMatch(/undefined|NaN|Infinity|\[object/);
  }
  expect(validos).toBeGreaterThan(100);
});
