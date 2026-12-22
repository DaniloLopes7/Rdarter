import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { CampoDaCor } from './CampoDaCor';
import { comGradiente, comParada, lugarDaParada, semParada } from './estado-do-seletor';
import { lerNumero } from './lerNumero';
import type { ControleDaCor } from './usarCor';

export function ParadaAtual({ cor }: { cor: ControleDaCor }) {
  const { gradiente: g, parada } = cor.estado, podeRemover = g.paradas.length > 2;
  return (
    <div className="rd-cor__linha rd-cor__parada-atual">
      <span>Cor {lugarDaParada(g, parada)} de {g.paradas.length}</span>
      <CampoDaCor nome="Posição da cor" numerico baixo largura={66} depois="%" valor={String(Math.round(g.paradas[parada]!.posicao * 100))} aoDigitar={t => { const n = lerNumero(t, 0, 100); if (n !== null) cor.mudar(comParada(cor.ler().parada, { posicao: n / 100 })); }} />
      <BotaoDeIcone icone="inverter" nome="Inverter o gradiente" title="Inverter" onClick={() => cor.mudar(comGradiente({ paradas: g.paradas.map(p => ({ ...p, posicao: 1 - p.posicao })) }))} />
      <BotaoDeIcone icone="excluir" nome="Remover esta cor" title={podeRemover ? 'Remover esta cor' : 'O gradiente precisa de duas cores'} aria-disabled={!podeRemover || undefined} onClick={() => cor.mudar(semParada(parada))} />
    </div>
  );
}
