import { expect, it } from 'vitest';
import { todosOsBlocos } from '../../nucleo/blocos';
import * as l from '../../nucleo/livre';
import { EXEMPLO_PAINEL, EXEMPLO_RELATORIO } from '../../nucleo/modelos';
import * as s from '../../nucleo/secoes';
import type { Projeto, TamanhoDePapel } from '../../nucleo/tipos';
import { validarProjeto } from '../../nucleo/validar';
import { caixa, codigo, congelar, projeto, sorteio } from './base';

const codigos = (p: Projeto) => todosOsBlocos(p).filter(b => b.tipo === 'codigo').map(b => b.id);

/** O histórico do app guarda o projeto anterior: vale se nenhuma função mexer no que recebeu. */
it('mover, desfazer e refazer muitas vezes devolve posições idênticas', () => {
  const r = sorteio(7), de = <T>(lista: readonly T[]) => lista[Math.floor(r() * lista.length)]!;
  for (const inicial of [EXEMPLO_PAINEL, EXEMPLO_RELATORIO]) {
    const passado: Projeto[] = [congelar(structuredClone(inicial))], copias = [JSON.stringify(inicial)];
    for (let i = 0; i < 300; i++) {
      const p = passado.at(-1)!, blocos = todosOsBlocos(p), secao = de(p.secoes), b = de(blocos).id, ids = [b, de(blocos).id], n = 'n' + i;
      const depois = de<() => Projeto>([
        () => s.moverBloco(p, b, { secao: secao.id, indice: Math.floor(r() * 8) }),
        () => s.duplicarBloco(p, b, n), () => s.quebrarPagina(p, b, secao.id, n), () => s.juntarComAnterior(p, secao.id),
        () => s.paraFluxo(p, secao.id).projeto, () => s.paraLivre(p, secao.id, {}), () => s.levarParaFluxo(p, b, n),
        () => s.trocarPapel(p, { ...p.pagina, tamanho: de<TamanhoDePapel>(['A4', 'A5', 'A3', 'Carta', 'Ofício']), orientacao: de(['retrato', 'paisagem'] as const) }),
        () => l.alinhar(p, secao.id, ids, de(['esquerda', 'centro', 'direita', 'topo', 'meio', 'base'] as const), {}),
        () => l.distribuir(p, secao.id, blocos.map(x => x.id), 'x', {}), () => l.agrupar(p, ids, n), () => l.desagrupar(p, ids),
        () => l.mudarCamada(p, ids, de(['frente', 'tras'] as const)), () => l.rodarAntes(p, b), () => l.ordenarPelaLeitura(p, secao.id), () => l.trazerParaDentro(p, b, {}),
      ])();
      const v = validarProjeto(depois);
      expect(v.ok || v.mensagem).toBe(true);
      if (v.ok) expect(v.projeto).toEqual(depois);
      if (todosOsBlocos(depois).length > 60) continue;
      passado.push(congelar(depois));
      copias.push(JSON.stringify(depois));
    }
    expect(passado.map(p => JSON.stringify(p))).toEqual(copias);
  }
});
it('A4, outro papel e A4 de novo: posições a até 0,2 mm', () => {
  const r = sorteio(3), a4 = projeto().pagina;
  const p = projeto(...Array.from({ length: 200 }, (_, i) => codigo('b' + i, l.arredondar(r() * 200), l.arredondar(r() * 280))));
  for (const tamanho of ['A5', 'Carta', 'Ofício', 'A3'] as const) for (const orientacao of ['retrato', 'paisagem'] as const) {
    const volta = s.trocarPapel(s.trocarPapel(p, { ...a4, tamanho, orientacao }), a4);
    for (const [i, b] of volta.secoes[0]!.blocos.entries()) for (const eixo of ['x', 'y'] as const)
      expect(Math.abs(b.moldura![eixo] - p.secoes[0]!.blocos[i]!.moldura![eixo])).toBeLessThanOrEqual(0.2000001);
  }
});
it('livre para fluxo empilha pela leitura e mantém a ordem em que os códigos rodam', () => {
  const p = projeto(codigo('ultimo', 18, 250), codigo('meio', 100, 20), { tipo: 'texto', id: 't', html: '<p>t</p>', moldura: caixa(18, 100) }, codigo('primeiro', 18, 20));
  const { projeto: f } = s.paraFluxo(p, 's1');
  expect(codigos(f)).toEqual(codigos(p));
  expect(f.secoes[0]!.blocos.map(b => b.tipo)).toEqual(['codigo', 'codigo', 'texto', 'codigo']);
  const r = sorteio(11);
  for (let i = 0; i < 50; i++) {
    const q = projeto(...Array.from({ length: 8 }, (_, n) => codigo('c' + n, Math.round(r() * 170), Math.round(r() * 250))));
    expect(codigos(s.paraFluxo(q, 's1').projeto)).toEqual(codigos(q));
  }
});
it('levar para página em fluxo usa a próxima que houver, mesmo depois de uma livre', () => {
  const p = projeto(codigo('a'), codigo('b'));
  p.secoes.push({ id: 's2', modo: 'livre', blocos: [codigo('c')] }, { id: 's3', modo: 'fluxo', blocos: [{ tipo: 'texto', id: 'd', html: '' }] });
  const com = s.levarParaFluxo(p, 'a', 'nova');
  expect(com.secoes.map(x => [x.id, x.blocos.map(b => b.id)])).toEqual([['s1', ['b']], ['s2', ['c']], ['s3', ['a', 'd']]]);
  const sem = s.levarParaFluxo({ ...p, secoes: p.secoes.slice(0, 2) }, 'a', 'nova');
  expect(sem.secoes.map(x => [x.id, x.modo, x.blocos.map(b => b.id)])).toEqual([['s1', 'livre', ['b']], ['nova', 'fluxo', ['a']], ['s2', 'livre', ['c']]]);
  const antes = { ...p, secoes: [p.secoes[2]!, p.secoes[0]!] };
  expect(s.levarParaFluxo(antes, 'a', 'nova').secoes.map(x => x.id)).toEqual(['s3', 's1', 'nova']);
});
