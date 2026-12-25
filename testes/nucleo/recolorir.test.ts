import { describe, expect, it } from 'vitest';
import { contraste } from '../../nucleo/cor';
import { MODELOS_NOVOS } from '../../nucleo/modelos/novos';
import { fundoDoTexto, paletaDoDocumento, recolorir } from '../../nucleo/recolorir';
import { matiz } from '../../nucleo/tom';
import { validarProjeto } from '../../nucleo/validar';
import type { Projeto } from '../../nucleo/tipos';

const modelo = (chave: string) => MODELOS_NOVOS.find((m) => m.chave === chave)!;
const fracos = (p: Projeto) => p.secoes.flatMap((s) => s.blocos.flatMap((b) => {
  const cor = (b.tipo === 'texto' || b.tipo === 'tabela') && b.estilo?.cor, fundo = cor && fundoDoTexto(b, s.blocos);
  return cor && fundo && contraste(cor, fundo) < ((b.estilo?.tamanho ?? 16) >= 24 ? 2.99 : 4.48) ? [`${s.id}/${b.id} ${cor} em ${fundo}: ${contraste(cor, fundo).toFixed(2)}`] : [];
}));
const distancia = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe.each(MODELOS_NOVOS.map((m) => [m.chave, m] as const))('cores de %s', (_, m) => {
  it.each(['#ffff00', '#101010', '#1f5eff', '#ffffff', '#c2185b'])('com destaque %s, todo texto continua legível', (destaque) => {
    const p = recolorir(m.criar(), m.cores, { destaque });
    expect(fracos(p)).toEqual([]);
    expect(validarProjeto(p)).toMatchObject({ ok: true, avisos: [] });
  });
  it('sem cor nova, nada muda', () => expect(recolorir(m.criar(), m.cores, {})).toEqual(m.criar()));
});
it('troca em estilo, em peça HTML e no código R, e não toca no texto', () => {
  const m = modelo('proposta'), antes = m.criar(), p = recolorir(antes, m.cores, { destaque: '#ff5a1f' }), tudo = JSON.stringify(p);
  expect(tudo).not.toContain(m.cores.destaque);
  expect(antes).toEqual(m.criar());
  const textos = (q: Projeto) => q.secoes.flatMap((s) => s.blocos.map((b) => (b.tipo === 'texto' ? b.html : b.tipo === 'elemento' ? b.campos : '')));
  expect(textos(p)).toEqual(textos(antes));
});
it('chega à cor pedida, ou ao tom mais perto dela que ainda deixa ler', () => {
  const m = modelo('noventa');
  const verde = paletaDoDocumento(recolorir(m.criar(), m.cores, { destaque: '#0b6b3a' })).destaque;
  expect(contraste(verde, '#0b6b3a')).toBeLessThan(1.25);
  expect(distancia(matiz(verde), matiz('#0b6b3a'))).toBeLessThan(8);
  // O limão da proposta tem texto preto em cima: um azul escuro clareia, e continua azul.
  const p = modelo('proposta'), novo = paletaDoDocumento(recolorir(p.criar(), p.cores, { destaque: '#12239e' })).destaque;
  expect(distancia(matiz(novo), matiz('#12239e'))).toBeLessThan(12);
  expect(contraste(novo, p.cores.tinta)).toBeGreaterThanOrEqual(4.5);
});
it('os tons parecidos com o destaque acompanham, e o papel tingido também', () => {
  const m = modelo('impacto'), p = recolorir(m.criar(), m.cores, { destaque: '#ff7ab0' }), cores = [...new Set(JSON.stringify(p).match(/#[0-9a-f]{6}/g))];
  for (const c of cores) expect(distancia(matiz(c), matiz(m.cores.destaque)), c).toBeGreaterThan(30);
});
it('descobre a paleta de um documento que não veio de um modelo', () => {
  for (const chave of ['proposta', 'noventa', 'impacto', 'mercado', 'empresa']) {
    const m = modelo(chave), achada = paletaDoDocumento(m.criar());
    expect(achada, chave).toMatchObject({ papel: m.cores.papel, destaque: m.cores.destaque });
  }
});
