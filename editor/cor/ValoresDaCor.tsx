import { corParaHex, hsvParaRgb, lerCor, rgbParaHsv } from '../../nucleo/cor';
import { CampoDaCor } from './CampoDaCor';
import { comCor, corAtual } from './estado-do-seletor';
import { lerNumero } from './lerNumero';
import type { ControleDaCor } from './usarCor';

export function ValoresDaCor({ cor }: { cor: ControleDaCor }) {
  const c = corAtual(cor.estado), rgb = hsvParaRgb(c);
  const hexadecimal = (texto: string) => {
    if (!/^#?([\da-f]{6}|[\da-f]{3})$/i.test(texto)) return;
    const nova = lerCor(texto.startsWith('#') ? texto : `#${texto}`), antes = corAtual(cor.ler());
    // Cinza não tem matiz: o anterior fica, para a pessoa voltar a ele.
    if (nova) cor.mudar(comCor({ s: nova.s, v: nova.v, h: nova.s ? nova.h : antes.h }));
  };
  const canal = (i: number) => (texto: string) => {
    const n = lerNumero(texto, 0, 255), antes = corAtual(cor.ler());
    if (n === null) return;
    const nova = rgbParaHsv(hsvParaRgb(antes).map((v, j) => j === i ? Math.round(n) : v), antes.a);
    cor.mudar(comCor({ ...nova, h: nova.s ? nova.h : antes.h }));
  };
  return (
    <div className="rd-cor__valores">
      <CampoDaCor nome="Cor em hexadecimal" maximoDeLetras={7} valor={corParaHex(c).toUpperCase()} aoDigitar={hexadecimal} />
      {(['R', 'G', 'B'] as const).map((l, i) => <CampoDaCor key={l} nome={['Vermelho', 'Verde', 'Azul'][i]!} antes={l} numerico valor={String(rgb[i])} aoDigitar={canal(i)} />)}
      <CampoDaCor nome="Opacidade em porcentagem" antes="%" numerico valor={String(Math.round(c.a * 100))} aoDigitar={t => { const n = lerNumero(t, 0, 100); if (n !== null) cor.mudar(comCor({ a: n / 100 })); }} />
    </div>
  );
}
