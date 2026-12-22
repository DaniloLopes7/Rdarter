import { lerGradiente } from '../../nucleo/cor';
import { lerPropriedade, limparCss } from '../../nucleo/elemento';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { abrirSeletor } from '../estado/interface';
import { usarRascunho } from '../estado/rascunho';

export function CoresProprias() {
  const css = limparCss(usarRascunho(s => s.rascunho.css)), fundo = lerPropriedade(css, 'background') || lerPropriedade(css, 'background-color') || 'var(--superficie)';
  return <>
    <TituloDeSecao>Cores próprias</TituloDeSecao>
    <Ferramentas>
      <Ferramenta nome="Texto" cor={lerPropriedade(css, 'color') || 'var(--tinta)'} aoClicar={e => abrirSeletor('texto', 'elemento', e.currentTarget, 'cima')} />
      <Ferramenta nome="Fundo" cor={fundo} aoClicar={e => abrirSeletor('fundo', 'elemento', e.currentTarget, 'cima', !!lerGradiente(fundo))} />
    </Ferramentas>
  </>;
}
