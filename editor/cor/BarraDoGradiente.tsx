import { useRef, type KeyboardEvent } from 'react';
import { corNaPosicao, corParaCss } from '../../nucleo/cor';
import { MAXIMO_DE_CORES, comParada, limitar, lugarDaParada, maiorEspaco, semParada, type Mudanca } from './estado-do-seletor';
import { passoDasSetas } from './passoDasSetas';
import type { ControleDaCor } from './usarCor';

const adicionar = (posicao: number): Mudanca => ({ gradiente: g }) =>
  g.paradas.length < MAXIMO_DE_CORES ? { gradiente: { ...g, paradas: [...g.paradas, { cor: corNaPosicao(g, posicao), posicao }] }, parada: g.paradas.length } : {};

export function BarraDoGradiente({ cor }: { cor: ControleDaCor }) {
  const trilho = useRef<HTMLDivElement>(null), { gradiente: g, parada } = cor.estado, cheio = g.paradas.length >= MAXIMO_DE_CORES;
  const faixa = [...g.paradas].sort((a, b) => a.posicao - b.posicao).map(p => `${corParaCss(p.cor)} calc(14px + (100% - 28px) * ${p.posicao.toFixed(3)})`).join(', ');
  const tecla = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return passoDasSetas(x => { if (x) cor.mudar(comParada(i, { posicao: limitar(cor.ler().gradiente.paradas[i]!.posicao + x / 100) })); })(e);
    e.preventDefault();
    if (g.paradas.length <= 2) return;
    // O último botão deixa de existir: o foco passa antes para o vizinho.
    if (i === g.paradas.length - 1 && e.currentTarget.previousElementSibling instanceof HTMLElement) e.currentTarget.previousElementSibling.focus();
    cor.mudar(semParada(i));
  };
  return (
    <div className="rd-cor__barra">
      <button
        type="button" className="rd-cor__adicionar" aria-label="Adicionar uma cor ao gradiente" title={cheio ? 'O gradiente já tem oito cores' : 'Clique para adicionar uma cor'} aria-disabled={cheio || undefined}
        style={{ background: `linear-gradient(90deg, ${faixa}), var(--xadrez)` }}
        onPointerDown={e => {
          if (cheio || !trilho.current) return;
          let nova = -1;
          // Segurar depois de adicionar já move a cor nova, no mesmo passo do desfazer.
          cor.arrastar(e, { regua: trilho.current, mover: x => { if (nova < 0) { nova = cor.ler().gradiente.paradas.length; cor.mudar(adicionar(x)); } else cor.mudar(comParada(nova, { posicao: x })); } });
        }}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!cheio) cor.mudar(adicionar(maiorEspaco(cor.ler().gradiente))); } }}
      />
      <div ref={trilho} className="rd-cor__trilho">
        {g.paradas.map((p, i) => (
          <button
            key={i} type="button" className="rd-cor__parada" aria-pressed={i === parada} aria-label={`Cor ${lugarDaParada(g, i)}, posição ${Math.round(p.posicao * 100)}%`} title="Arraste para mover"
            style={{ left: `${p.posicao * 100}%`, background: corParaCss({ ...p.cor, a: 1 }) }}
            onPointerDown={e => { cor.escolherParada(i); cor.arrastar(e, { regua: trilho.current ?? undefined, comFolga: true, mover: x => cor.mudar(comParada(i, { posicao: x })) }); }}
            onFocus={() => cor.escolherParada(i)} onKeyDown={tecla(i)}
          />
        ))}
      </div>
    </div>
  );
}
