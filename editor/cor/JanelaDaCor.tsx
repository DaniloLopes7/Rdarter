import { useRef } from 'react';
import { CORES_SUGERIDAS, GRADIENTES_PRONTOS, corParaCss, corParaHex, lerCor, lerGradiente } from '../../nucleo/cor';
import { Alternador } from '../comum/Alternador';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { fecharSeletor, type SeletorAberto } from '../estado/interface';
import { usarFocoPreso } from '../janelas/usarFocoPreso';
import { Amostras } from './Amostras';
import { AreaDaCor } from './AreaDaCor';
import { BarraDoGradiente } from './BarraDoGradiente';
import { FaixaDaCor } from './FaixaDaCor';
import { FormaDoGradiente } from './FormaDoGradiente';
import { LeituraDaCor } from './LeituraDaCor';
import { ParadaAtual } from './ParadaAtual';
import { ValoresDaCor } from './ValoresDaCor';
import { capturarCor, temContaGotas } from './contaGotas';
import { comCor, comModo, corAtual } from './estado-do-seletor';
import type { Origem } from './origem';
import { usarCor } from './usarCor';

const MODOS = [{ valor: 'cor', rotulo: 'Cor' }, { valor: 'gradiente', rotulo: 'Gradiente' }] as const;
const ARCO_IRIS = 'linear-gradient(90deg, #f00, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00)';

export function JanelaDaCor({ seletor, origem }: { seletor: SeletorAberto; origem: Origem }) {
  const caixa = useRef<HTMLDivElement>(null), cor = usarCor(seletor, origem);
  usarFocoPreso(caixa);
  const { estado } = cor, c = corAtual(estado), gradiente = estado.modo === 'gradiente', deFundo = seletor.alvo === 'fundo', hex = corParaHex(c), opaca = c.a >= 0.995 ? hex : '';
  const escolher = (valor: string) => { const nova = lerCor(valor); if (nova) cor.mudar(comCor(nova)); };
  return (
    <div ref={caixa} tabIndex={-1} className="rd-flutuante rd-seletor" role="dialog" aria-label={origem.titulo} style={{ top: seletor.topo, maxHeight: `calc(100% - ${seletor.topo + 12}px)` }}>
      {seletor.bico && <span aria-hidden="true" className="rd-seletor__bico" />}
      <div className="rd-seletor__corpo">
        <div className="rd-seletor__topo">
          <h2>{origem.titulo}</h2>
          <button type="button" className="rd-ligacao" aria-disabled={!origem.redefinir || undefined} title="Voltar à cor de antes da personalização" onClick={() => origem.redefinir?.()}>Redefinir</button>
          {temContaGotas() && <BotaoDeIcone icone="conta-gotas" tamanhoDoIcone={19} nome="Capturar uma cor da tela" onClick={() => void capturarCor().then(h => { if (h && caixa.current) escolher(h); })} />}
          <BotaoDeIcone icone="fechar" nome="Fechar" onClick={fecharSeletor} />
        </div>
        {deFundo && <Alternador esticado rotulo="Tipo de preenchimento" valor={estado.modo} opcoes={MODOS} aoMudar={m => cor.mudar(comModo(m))} />}
        {gradiente && <><BarraDoGradiente cor={cor} /><FormaDoGradiente cor={cor} /><ParadaAtual cor={cor} /></>}
        <AreaDaCor cor={cor} />
        <div className="rd-cor__faixas">
          <FaixaDaCor nome="Matiz" maximo={360} valor={Math.round(c.h)} fundo={ARCO_IRIS} cor={cor} aoMudar={h => cor.mudar(comCor({ h }))} />
          <FaixaDaCor nome="Opacidade" maximo={100} valor={Math.round(c.a * 100)} fundo={`linear-gradient(90deg, transparent, ${corParaCss({ ...c, a: 1 })}), var(--xadrez)`} cor={cor} aoMudar={a => cor.mudar(comCor({ a: a / 100 }))} />
        </div>
        <ValoresDaCor cor={cor} />
        {!gradiente && origem.usadas.length > 0 && <Amostras titulo={origem.tituloDasUsadas} cores={origem.usadas.map(v => ({ nome: v, valor: v }))} atual={opaca} aoEscolher={escolher} />}
        {gradiente
          ? <Amostras titulo="Gradientes prontos" cores={GRADIENTES_PRONTOS} atual={estado.valor} aoEscolher={v => { const g = lerGradiente(v); if (g) cor.mudar(() => ({ gradiente: g, parada: 0 })); }} />
          : <Amostras titulo="Sugestões" cores={CORES_SUGERIDAS} atual={opaca} aoEscolher={escolher} />}
        {origem.comLeitura && <LeituraDaCor texto={deFundo ? origem.texto : estado.valor} fundo={deFundo ? estado.valor : origem.fundo} ajustar={cor.ajustar} aoMudarAjuste={deFundo ? cor.mudarAjuste : undefined} />}
      </div>
    </div>
  );
}
