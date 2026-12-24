import { useMemo } from 'react';
import { TEMAS, lerGradiente } from '../../nucleo/cor';
import { lerPropriedade, limparCss, mudarPropriedades } from '../../nucleo/elemento';
import type { NomeDeTema } from '../../nucleo/tipos';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { Separador } from '../comum/Separador';
import { TemaDeCor } from '../comum/TemaDeCor';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { abrirSeletor, fecharSeletor } from '../estado/interface';
import { seletorEmEdicao } from '../estado/quadro';
import { mudarRascunho, usarRascunho } from '../estado/rascunho';
import { EscolhaDeFonte } from './EscolhaDeFonte';

const PROPRIEDADES = ['background', 'background-color', 'color', 'font-family', 'text-align', 'box-shadow', 'font-weight', 'font-style', 'border', 'padding', 'border-radius'] as const;
type Propriedade = (typeof PROPRIEDADES)[number];
const ALINHAR = { left: ['alinhar-esquerda', 'center'], center: ['alinhar-centro', 'right'], right: ['alinhar-direita', 'left'] } as const;
const NOMES: readonly NomeDeTema[] = ['branco', 'azul', 'verde', 'amarelo'];

const mudar = (mudancas: Partial<Record<Propriedade, string | null>>, etiqueta?: string) => {
  const seletor = seletorEmEdicao(usarRascunho.getState());
  mudarRascunho(r => ({ css: mudarPropriedades(r.css, mudancas, seletor) }), etiqueta && `${seletor}:${etiqueta}`);
};

interface Props { titulo?: string; /** Só para uma peça: as do quadro têm tamanhos diferentes. */ tamanhoDaLetra?: { valor: number; aoMudar: (px: number) => void } }
/** Os controles leem e escrevem na regra da peça selecionada ou, sem nenhuma, na da caixa de fora do elemento. */
export function AparenciaDoElemento({ titulo = 'Cores do elemento', tamanhoDaLetra }: Props) {
  const css = usarRascunho(s => s.rascunho.css), seletor = usarRascunho(seletorEmEdicao);
  // As cores daqui pintam botões da janela, fora do shadow root: passam pela limpeza antes.
  const v = useMemo(() => { const limpo = limparCss(css); return Object.fromEntries(PROPRIEDADES.map(p => [p, lerPropriedade(limpo, p, seletor) ?? ''])) as Record<Propriedade, string>; }, [css, seletor]);
  const fundo = v.background || v['background-color'], negrito = /bold|[6-9]00/.test(v['font-weight']), italico = v['font-style'] === 'italic';
  const borda = !!v.border && !/^(0|none)\b/.test(v.border), sombra = !!v['box-shadow'] && v['box-shadow'] !== 'none';
  const [iconeDeAlinhar, proximo] = Object.hasOwn(ALINHAR, v['text-align']) ? ALINHAR[v['text-align'] as keyof typeof ALINHAR] : ALINHAR.left;
  return <>
    <TituloDeSecao>{titulo}</TituloDeSecao>
    <TemaDeCor
      atual={NOMES.find(t => TEMAS[t].fundo === fundo && TEMAS[t].texto === v.color) ?? null}
      corPropria={fundo && !NOMES.some(t => TEMAS[t].fundo === fundo) ? fundo : null}
      aoEscolher={t => { fecharSeletor(); mudar({ background: TEMAS[t].fundo, color: TEMAS[t].texto, 'background-color': null }); }}
      aoAbrirSeletor={e => abrirSeletor('fundo', 'elemento', e.currentTarget, 'baixo', !!lerGradiente(fundo))}
    />
    <Separador />
    <TituloDeSecao>Ajustes</TituloDeSecao>
    <Ferramentas>
      <EscolhaDeFonte valor={v['font-family']} aoMudar={f => mudar({ 'font-family': f || null })} />
      <Ferramenta nome="Sombra" icone="sombra" ligada={sombra} aoClicar={() => mudar({ 'box-shadow': sombra ? null : '0 6px 18px rgba(0, 0, 0, 0.16)' })} />
      <Ferramenta nome="Alinhar" icone={iconeDeAlinhar} aoClicar={() => mudar({ 'text-align': proximo })} />
      <Deslizante nome="Recuo" icone="recuo" esticado style={{ gridColumn: 4, gridRow: '2 / 4' }} minimo={0} maximo={60} valor={parseFloat(v.padding) || 0} aoMudar={n => mudar({ padding: `${n}px` }, 'recuo')} />
      <Deslizante nome="Cantos" icone="cantos" esticado style={{ gridColumn: 5, gridRow: '2 / 4' }} minimo={0} maximo={48} valor={parseFloat(v['border-radius']) || 0} aoMudar={n => mudar({ 'border-radius': `${n}px` }, 'cantos')} />
      <Ferramenta nome="Negrito" icone="negrito" linha={3} ligada={negrito} aoClicar={() => mudar({ 'font-weight': negrito ? null : 'bold' })} />
      <Ferramenta nome="Itálico" icone="italico" linha={3} ligada={italico} aoClicar={() => mudar({ 'font-style': italico ? null : 'italic' })} />
      <Ferramenta nome="Borda" icone="borda" linha={3} ligada={borda} aoClicar={() => mudar({ border: borda ? null : '2px solid currentColor' })} />
    </Ferramentas>
    {tamanhoDaLetra && <div className="rd-tamanho-da-letra"><CampoNumerico inteiro unidade="em pixels" letra="T" nome="Tamanho da letra" minimo={6} maximo={300} valor={tamanhoDaLetra.valor} aoMudar={tamanhoDaLetra.aoMudar} /><span>Tamanho da letra</span></div>}
  </>;
}
