import { aplicarEstilo } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, BlocoForma, Estilo } from '../../nucleo/tipos';
import { Cartao } from '../comum/Cartao';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { Separador } from '../comum/Separador';
import { TemaDeCor } from '../comum/TemaDeCor';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarDocumento } from '../estado/documento';
import { abrirSeletor } from '../estado/interface';
import { lerGradiente } from '../../nucleo/cor';
import '../livre/livre.css';

const FORMAS = [['retangulo', 'Retângulo'], ['oval', 'Oval'], ['linha', 'Linha']] as const;
const CONTORNOS = [[0, 'Sem contorno'], [1, 'Fino'], [2, 'Médio'], [4, 'Grosso']] as const;
const ESPESSURA_DA_LINHA = 0.7, ALTURA_MINIMA = 40;

function trocarForma(b: BlocoForma, forma: BlocoForma['forma']): BlocoForma {
  const m = b.moldura;
  if (!m || (forma === 'linha') === (b.forma === 'linha')) return { ...b, forma };
  if (forma !== 'linha') return { ...b, forma, moldura: { ...m, altura: Math.max(m.altura, ALTURA_MINIMA) } };
  const { borda: _, ...estilo } = b.estilo ?? {};
  return { ...b, forma, estilo, moldura: { ...m, altura: ESPESSURA_DA_LINHA } };
}

/** Cor, tipo, contorno, cantos e opacidade da forma. */
export function Forma({ bloco }: { bloco: BlocoForma }) {
  const e = bloco.estilo ?? {}, vazia = e.fundo === 'transparent', opacidade = bloco.opacidade ?? 100, contorno = e.borda === true ? 1 : e.borda || 0;
  const mudar = (f: (b: BlocoForma) => Bloco, etiqueta?: string) => mudarDocumento(p => trocarBloco(p, bloco.id, b => b.tipo === 'forma' ? f(b) : b), etiqueta && `${bloco.id}:${etiqueta}`);
  const estilo = (mudanca: Partial<Estilo>) => mudar(b => aplicarEstilo(b, mudanca));
  return (
    <>
      <TituloDeSecao>Cor da forma</TituloDeSecao>
      <TemaDeCor
        atual={e.fundo || e.cor ? null : e.tema ?? 'branco'} corPropria={e.fundo} aoEscolher={tema => estilo({ tema })}
        aoAbrirSeletor={c => abrirSeletor('fundo', 'bloco', c.currentTarget, 'baixo', !!e.fundo && !!lerGradiente(e.fundo))}
      />
      <Separador />
      <TituloDeSecao>Forma</TituloDeSecao>
      <Ferramentas>
        <Cartao className="rd-forma__cartao">
          <span className="rd-forma__nome">{FORMAS.find(f => f[0] === bloco.forma)![1]}</span>
          <label>
            <span>Contorno</span>
            <select value={contorno} onChange={c => estilo({ borda: Number(c.target.value) || false })}>
              {CONTORNOS.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
            </select>
          </label>
        </Cartao>
        <Ferramenta nome="Contorno" icone="borda" rotulo="Escolher a cor do contorno" aoClicar={c => abrirSeletor('texto', 'bloco', c.currentTarget, 'baixo')} />
        <Ferramenta nome="Preencher" icone="preencher" ligada={!vazia} aoClicar={() => mudar(b => { const { fundo: _, ...resto } = b.estilo ?? {}; return { ...b, estilo: vazia ? resto : { ...resto, fundo: 'transparent' } }; })} />
        {bloco.forma === 'retangulo' && <Deslizante nome="Cantos" icone="cantos" minimo={0} maximo={60} valor={bloco.cantos ?? 10} esticado style={{ gridColumn: 4, gridRow: '2 / 4' }} aoMudar={cantos => mudar(b => ({ ...b, cantos }), 'cantos')} />}
        <Deslizante nome="Opacidade" icone="ver" minimo={10} maximo={100} passo={5} valor={opacidade} texto={`${opacidade}%`} esticado style={{ gridColumn: 5, gridRow: '2 / 4' }} aoMudar={n => mudar(b => ({ ...b, opacidade: n }), 'opacidade')} />
        {FORMAS.map(([forma, nome]) => <Ferramenta key={forma} nome={nome} icone={forma} linha={3} ligada={bloco.forma === forma} aoClicar={() => mudar(b => trocarForma(b, forma))} />)}
      </Ferramentas>
    </>
  );
}
