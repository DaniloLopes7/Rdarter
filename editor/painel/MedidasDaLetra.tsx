import { ESTILO_PADRAO } from '../../nucleo/blocos';
import { pesosDaFonte } from '../../nucleo/fontes';
import type { BlocoTabela, BlocoTexto } from '../../nucleo/tipos';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Cartao } from '../comum/Cartao';
import { usarDocumento } from '../estado/documento';
import { mudarEstilo } from './mudar-bloco';

const PESOS: Record<number, string> = { 100: 'Finíssima', 200: 'Muito leve', 300: 'Leve', 400: 'Normal', 500: 'Média', 600: 'Seminegrito', 700: 'Negrito', 800: 'Muito negrito', 900: 'Preta' };

/** Medida exata, peso e espaço entre as letras: o que os controles grandes não alcançam. */
export function MedidasDaLetra({ bloco: b }: { bloco: BlocoTexto | BlocoTabela }) {
  const e = { ...ESTILO_PADRAO, ...b.estilo }, fontes = usarDocumento(s => s.projeto?.fontes), pesos = pesosDaFonte(e.fonte, fontes), peso = b.estilo?.peso ?? 400;
  const lista = pesos.includes(peso) ? pesos : [...pesos, peso].sort((x, y) => x - y);
  return (
    <Cartao className="rd-medidas-da-letra">
      <CampoNumerico letra="px" nome="Tamanho da letra" unidade="em pixels" valor={e.tamanho} minimo={6} maximo={160} aoMudar={tamanho => mudarEstilo(b.id, { tamanho }, 'tamanho')} />
      <CampoNumerico letra="%" nome="Espaço entre as letras" unidade="em % do tamanho da letra" valor={(b.estilo?.espacamento ?? 0) * 100} minimo={-10} maximo={50} aoMudar={n => mudarEstilo(b.id, { espacamento: +(n / 100).toFixed(4) }, 'espacamento')} />
      <label className="rd-numero" title="Peso da letra">
        <select aria-label="Peso da letra" value={peso} disabled={!!e.negrito} onChange={x => mudarEstilo(b.id, { peso: Number(x.target.value) })}>
          {lista.map(p => <option key={p} value={p}>{PESOS[p] ?? p}</option>)}
        </select>
      </label>
    </Cartao>
  );
}
