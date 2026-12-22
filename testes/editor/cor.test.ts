import { describe, expect, it } from 'vitest';
import { comCor, comGradiente, comModo, lerEstado, lugarDaParada, maiorEspaco, semParada, valorDe, type EstadoDaCor, type Mudanca } from '../../editor/cor/estado-do-seletor';
import { coresDoBloco, pintarBloco, pintarCss } from '../../editor/cor/origem';
import { lerNumero } from '../../editor/cor/lerNumero';
import { contraste } from '../../nucleo/cor';
import type { Bloco } from '../../nucleo/tipos';

const aplicar = (e: EstadoDaCor, ...ms: Mudanca[]) => ms.reduce<EstadoDaCor>((a, m) => ({ ...a, ...m(a) }), e);
const GRADIENTE = 'linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)';
const texto = { tipo: 'texto', id: 'a', html: '<p>x</p>' } as unknown as Bloco;

describe('estado do seletor', () => {
  it('lê e devolve cor e gradiente', () => {
    expect(valorDe(lerEstado('#102030', 'fundo'))).toBe('#102030');
    expect(lerEstado(GRADIENTE, 'fundo')).toMatchObject({ modo: 'gradiente', gradiente: { angulo: 90 } });
    expect(lerEstado(GRADIENTE, 'fundo').gradiente.paradas).toHaveLength(3);
  });
  it('guarda o matiz ao passar por um cinza', () => {
    const e = aplicar(lerEstado('#ff0000', 'fundo'), comCor({ h: 200 }), comCor({ s: 0 }), comCor({ s: 1 }));
    expect(e.solida.h).toBe(200);
  });
  it('ir a Cor e voltar mantém o gradiente', () => {
    const e = lerEstado(GRADIENTE, 'fundo');
    expect(valorDe(aplicar(e, comModo('cor'), comModo('gradiente')))).toBe(valorDe(e));
  });
  it('remove paradas até sobrarem duas', () => {
    const e = aplicar(lerEstado(GRADIENTE, 'fundo', 2), semParada(2), semParada(1));
    expect(e.gradiente.paradas).toHaveLength(2);
    expect(e.parada).toBeLessThan(2);
  });
  it('numera pela posição e acha o maior espaço', () => {
    const { gradiente: g } = aplicar(lerEstado(GRADIENTE, 'fundo'), comGradiente({ paradas: lerEstado(GRADIENTE, 'fundo').gradiente.paradas.map((p, i) => ({ ...p, posicao: [1, 0.2, 0][i]! })) }));
    expect(lugarDaParada(g, 0)).toBe(3);
    expect(maiorEspaco(g)).toBeCloseTo(0.6);
  });
  it('só aceita número inteiro ou decimal', () => expect([lerNumero('300', 0, 255), lerNumero('12,5', 0, 100), lerNumero('', 0, 9), lerNumero('1a', 0, 9)]).toEqual([255, 12.5, null, null]));
});

describe('onde a cor é gravada', () => {
  it('no elemento, troca background-color por background e ajusta o texto', () => {
    const css = pintarCss('.a { background-color: #fff; color: #17181a; }', 'fundo', { valor: '#102030', ajustarTexto: true });
    expect(css).toContain('background: #102030');
    expect(css).not.toContain('background-color');
    expect(css).not.toContain('#17181a');
  });
  it('sem Ajustar texto, o texto fica', () => expect(pintarCss('.a { color: #17181a; }', 'fundo', { valor: '#102030', ajustarTexto: false })).toContain('#17181a'));
  it('no bloco, grava no estilo e mantém a leitura', () => {
    const { fundo, texto: cor } = coresDoBloco(pintarBloco(texto, 'fundo', { valor: '#102030', ajustarTexto: true }));
    expect(fundo).toBe('#102030');
    expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5);
  });
  it('a cor do texto não mexe no fundo', () => expect(coresDoBloco(pintarBloco(texto, 'texto', { valor: '#aa0000', ajustarTexto: true }))).toEqual({ ...coresDoBloco(texto), texto: '#aa0000' }));
});
