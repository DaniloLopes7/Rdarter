import { COR_DAS_FOLHAS } from '../../nucleo/folhas';
import type { BlocoFolhas } from '../../nucleo/tipos';
import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Cartao } from '../comum/Cartao';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { mudarFolhas, sortearSemente, usarFolhas } from '../estado/folhas';
import { abrirSeletor } from '../estado/interface';

const COMPOSICOES = [{ valor: 'capa', rotulo: 'Quatro plantas' }, { valor: 'capitulo', rotulo: 'Duas ou três' }] as const;

/** Desenho sorteado em uma matriz de pontos. O número repete o mesmo desenho em outro bloco da mesma medida. */
export function PropriedadesDasFolhas({ bloco }: { bloco: BlocoFolhas }) {
  const pendente = usarFolhas(s => s.pendente?.id === bloco.id ? s.pendente.mudanca : null), b = { ...bloco, ...pendente }, altura = Math.round((1 - b.topo) * 100);
  return <>
    <TituloDeSecao>Folhas</TituloDeSecao>
    <Alternador rotulo="Composição" esticado className="rd-painel__alternador" valor={b.composicao} opcoes={COMPOSICOES} aoMudar={composicao => void mudarFolhas(b.id, { composicao })} />
    <Ferramentas className="rd-folhas">
      <Cartao className="rd-letra-do-bloco">
        <strong>Desenho nº</strong>
        <CampoNumerico letra="" nome="Número do desenho" unidade="" inteiro valor={b.semente} minimo={0} maximo={2147483647} aoMudar={semente => void mudarFolhas(b.id, { semente }, 'semente')} />
        <p>O mesmo número repete o desenho.</p>
      </Cartao>
      <Ferramenta nome="Cor" rotulo="Escolher a cor das folhas" cor={b.estilo?.cor ?? COR_DAS_FOLHAS} aoClicar={e => abrirSeletor('texto', 'bloco', e.currentTarget, 'baixo')} />
      <Deslizante nome="Altura" rotulo="Altura das plantas" icone="tamanho" minimo={10} maximo={100} valor={altura} texto={`${altura}%`} esticado style={{ gridColumn: 5, gridRow: '1 / 3' }} aoMudar={n => void mudarFolhas(b.id, { topo: +(1 - n / 100).toFixed(3) }, 'topo')} />
    </Ferramentas>
    <Botao className="rd-painel__inteiro" indisponivel={!!pendente} aria-live="polite" onClick={() => void mudarFolhas(b.id, { semente: sortearSemente() })}>{pendente ? 'Desenhando…' : 'Gerar outra'}</Botao>
  </>;
}
