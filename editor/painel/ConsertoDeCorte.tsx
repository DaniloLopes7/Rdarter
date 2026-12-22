import { arredondar, type AvisoDeCorte } from '../../nucleo/livre';
import type { Bloco } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { Icone } from '../comum/Icone';
import { usarMedidas } from '../estado/medidas';
import { aumentarMoldura, levarParaPaginaEmFluxo, reduzirConteudo, trazerParaDentro } from '../livre/acoes';

const mm = (n: number) => String(arredondar(n)).replace('.', ',');

/** O que fazer quando o bloco não cabe na moldura ou passa da página. */
export function ConsertoDeCorte({ bloco, tipo, comRodape }: { bloco: Bloco; tipo: AvisoDeCorte['tipo']; comRodape: boolean }) {
  const precisa = usarMedidas(s => s.alturas[bloco.id] ?? 0), naoCabe = tipo === 'nao-cabe';
  return (
    <div role="status" className="rd-conserto">
      <h3><Icone nome="aviso" tamanho={18} />{naoCabe ? 'O conteúdo não cabe na moldura' : 'Parte do bloco está fora da página'}</h3>
      <p>{naoCabe ? `Ele precisa de ${mm(precisa)} mm de altura e a moldura tem ${mm(bloco.moldura!.altura)} mm. O que passar disso não sai no PDF.`
        : comRodape ? 'O que passa da borda ou entra na faixa do rodapé não sai no PDF.' : 'O que passa da borda não sai no PDF.'}</p>
      <div>
        {naoCabe ? <>
          <Botao onClick={() => aumentarMoldura(bloco.id)}>Aumentar a moldura</Botao>
          <Botao onClick={() => reduzirConteudo(bloco.id)}>Reduzir o conteúdo</Botao>
          <Botao onClick={() => levarParaPaginaEmFluxo(bloco.id)}>Levar para página em fluxo</Botao>
        </> : <Botao onClick={() => trazerParaDentro(bloco.id)}>Trazer para dentro</Botao>}
      </div>
    </div>
  );
}
