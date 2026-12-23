import { useState } from 'react';
import type { Ajuste } from '../../nucleo/item';
import { Campo } from '../comum/Campo';

const escrever = (n: number) => String(n).replace('.', ',');
/** Passo redondo, com perto de cem paradas entre os limites. */
export const passoEntre = (minimo: number, maximo: number, inteiro: boolean) => inteiro ? 1 : 10 ** Math.floor(Math.log10((maximo - minimo) / 50));

interface Props { ajuste: Extract<Ajuste, { tipo: 'numero' }>; id?: string; valor: number; aoMudar: (valor: number) => void }

/** Com limites no comentário da função, um controle deslizante. Sem eles, um campo que aceita vírgula. */
export function NumeroDoAjuste({ ajuste: a, id, valor, aoMudar }: Props) {
  const [digitado, setDigitado] = useState<string | null>(null);
  if (a.minimo !== undefined && a.maximo !== undefined) {
    return (
      <label className="rd-painel__largura">
        <span>{a.rotulo}<span>{escrever(valor)}</span></span>
        <input id={id} type="range" min={a.minimo} max={a.maximo} step={passoEntre(a.minimo, a.maximo, a.inteiro)} value={valor} aria-valuetext={escrever(valor)} onChange={e => aoMudar(Number(e.target.value))} />
      </label>
    );
  }
  return (
    <Campo id={id} nome={a.rotulo} inputMode="decimal" data-desfazer-do-app="" valor={digitado ?? escrever(valor)} onBlur={() => setDigitado(null)} aoMudar={t => {
      setDigitado(t);
      const n = Number(t.trim().replace(',', '.'));
      if (t.trim() && Number.isFinite(n) && (!a.inteiro || Number.isInteger(n))) aoMudar(n);
    }} />
  );
}
