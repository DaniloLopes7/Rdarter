import type { CSSProperties } from 'react';
import { lugar, type Papel } from './caixa';
import { usarGesto } from './gesto';

/** Guias, vãos iguais, etiqueta de medida e laço. Só existe enquanto o mouse arrasta. */
export function MarcasDoGesto({ secao, papel }: { secao: string; papel: Papel }) {
  const gesto = usarGesto(s => s.gesto?.secao === secao ? s.gesto : null);
  if (!gesto) return null;
  const { caixa, guias = [], espacos = [], texto, tipo } = gesto;
  const traco = (eixo: 'x' | 'y', em: number, de: number, ate: number): CSSProperties => {
    const p = eixo === 'x' ? lugar({ x: em, y: de, largura: 0, altura: ate - de }, papel) : lugar({ x: de, y: em, largura: ate - de, altura: 0 }, papel);
    return { ...p, [eixo === 'x' ? 'width' : 'height']: 1 };
  };
  const prender = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const { left, top } = lugar({ x: prender(caixa.x + caixa.largura / 2, 18, papel.largura - 18), y: Math.min(caixa.y + caixa.altura, papel.altura - 12), largura: 0, altura: 0 }, papel);
  return (
    <>
      {guias.map((g, i) => <div key={i} className="rd-guia" style={traco(g.eixo, g.em, g.de, g.ate)} />)}
      {espacos.map((e, i) => <div key={i} className={`rd-guia rd-vao rd-vao--${e.eixo}`} style={traco(e.eixo === 'x' ? 'y' : 'x', e.em, e.de, e.ate)} />)}
      {tipo === 'laco' && <div className="rd-laco" style={lugar(caixa, papel)} />}
      {texto && <div role="status" className="rd-medida rd-livre__medida" style={{ left, top }}>{texto}</div>}
    </>
  );
}
