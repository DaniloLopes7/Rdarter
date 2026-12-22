import { corParaCss } from '../../nucleo/cor';
import { comCor, corAtual, limitar } from './estado-do-seletor';
import { passoDasSetas } from './passoDasSetas';
import type { ControleDaCor } from './usarCor';

export function AreaDaCor({ cor }: { cor: ControleDaCor }) {
  const c = corAtual(cor.estado), s = Math.round(c.s * 100), v = Math.round(c.v * 100);
  return (
    <button
      type="button" role="slider" className="rd-cor__area" aria-label="Saturação e brilho" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s} aria-valuetext={`Saturação ${s}%, brilho ${v}%`}
      style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${c.h}, 100%, 50%)` }}
      onPointerDown={e => cor.arrastar(e, { mover: (x, y) => cor.mudar(comCor({ s: x, v: 1 - y })) })}
      onKeyDown={passoDasSetas((x, y) => { const a = corAtual(cor.ler()); cor.mudar(comCor({ s: limitar(a.s + x / 100), v: limitar(a.v + y / 100) })); })}
    ><span className="rd-cor__pino" style={{ left: `${c.s * 100}%`, top: `${(1 - c.v) * 100}%`, background: corParaCss({ ...c, a: 1 }) }} /></button>
  );
}
