import type { Gradiente } from '../../nucleo/cor';
import { Alternador } from '../comum/Alternador';
import { CampoDaCor } from './CampoDaCor';
import { comGradiente } from './estado-do-seletor';
import { lerNumero } from './lerNumero';
import { passoDasSetas } from './passoDasSetas';
import type { ControleDaCor } from './usarCor';

const TIPOS: readonly { valor: Gradiente['tipo']; rotulo: string }[] = [{ valor: 'linear', rotulo: 'Linear' }, { valor: 'radial', rotulo: 'Radial' }, { valor: 'conico', rotulo: 'Cônico' }];
const ORIGENS = [
  ['center', 'Centro'], ['top', 'Em cima'], ['bottom', 'Embaixo'], ['left', 'Esquerda'], ['right', 'Direita'],
  ['top left', 'Canto superior esquerdo'], ['top right', 'Canto superior direito'], ['bottom left', 'Canto inferior esquerdo'], ['bottom right', 'Canto inferior direito'],
] as const;

export function FormaDoGradiente({ cor }: { cor: ControleDaCor }) {
  const { tipo, angulo, origem } = cor.estado.gradiente, graus = Math.round(angulo);
  const girar = (_x: number, _y: number, e: PointerEvent, r: DOMRect) => {
    const exato = Math.round(Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI + 360) % 360;
    cor.mudar(comGradiente({ angulo: e.shiftKey ? exato : Math.round(exato / 5) * 5 % 360 }));
  };
  return (
    <div className="rd-cor__linha rd-cor__forma">
      <Alternador esticado rotulo="Forma do gradiente" valor={tipo} opcoes={TIPOS} aoMudar={t => cor.mudar(comGradiente({ tipo: t }))} />
      {tipo === 'radial'
        ? <label className="rd-campo-da-cor rd-campo-da-cor--justo" style={{ width: 112 }}>
            <select aria-label="Origem do gradiente" value={origem} onChange={e => cor.mudar(comGradiente({ origem: e.target.value }))}>
              {ORIGENS.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
              {!ORIGENS.some(([v]) => v === origem) && <option value={origem}>{origem}</option>}
            </select>
          </label>
        : <>
            <button
              type="button" role="slider" className="rd-cor__giro" aria-label="Girar o gradiente" aria-valuemin={0} aria-valuemax={359} aria-valuenow={graus} aria-valuetext={`${graus} graus`} title="Arraste para girar"
              onPointerDown={e => cor.arrastar(e, { mover: girar })}
              onKeyDown={passoDasSetas((x, y) => cor.mudar(e => comGradiente({ angulo: (Math.round(e.gradiente.angulo) + x + y + 360) % 360 })(e)))}
            ><span style={{ transform: `rotate(${angulo}deg)` }} /></button>
            <CampoDaCor nome="Ângulo em graus" numerico largura={66} depois="°" valor={String(graus)} aoDigitar={t => { const n = lerNumero(t, 0, 360); if (n !== null) cor.mudar(comGradiente({ angulo: n % 360 })); }} />
          </>}
    </div>
  );
}
