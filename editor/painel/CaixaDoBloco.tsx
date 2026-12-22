import type { Bloco } from '../../nucleo/tipos';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { coresDoBloco } from '../cor/origem';
import { abrirSeletor } from '../estado/interface';
import { alternarMeiaPagina } from '../pagina/MenuDoBloco';
import { mudarEstilo } from './mudar-bloco';

/** Cores, borda e espaço em volta. A imagem de página livre só tem o contorno. */
export function CaixaDoBloco({ bloco: b }: { bloco: Bloco }) {
  const { fundo, texto } = coresDoBloco(b), borda = !!b.estilo?.borda, recuo = b.estilo?.recuo ?? 0, livre = !!b.moldura, soContorno = livre && b.tipo === 'imagem';
  return <>
    <TituloDeSecao>{soContorno ? 'Contorno' : 'Caixa'}</TituloDeSecao>
    <Ferramentas>
      <Ferramenta nome={soContorno ? 'Cor' : 'Texto'} cor={texto} aoClicar={e => abrirSeletor('texto', 'bloco', e.currentTarget, 'cima')} />
      {!soContorno && <Ferramenta nome="Fundo" cor={fundo} aoClicar={e => abrirSeletor('fundo', 'bloco', e.currentTarget, 'cima')} />}
      <Ferramenta nome="Borda" icone="borda" ligada={borda} aoClicar={() => mudarEstilo(b.id, { borda: !borda, ...(soContorno && { recuo: 0 }) })} />
      {!soContorno && <Ferramenta nome="Recuo" icone="recuo" ligada={recuo > 10} aoClicar={() => mudarEstilo(b.id, { recuo: recuo > 10 ? 0 : 20 })} />}
      {!livre && <Ferramenta nome="Meia página" icone="meia-pagina" ligada={b.largura === 'meia'} aoClicar={() => alternarMeiaPagina(b.id)} />}
    </Ferramentas>
  </>;
}
