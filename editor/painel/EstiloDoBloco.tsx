import { ESTILO_PADRAO } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { TemaDeCor } from '../comum/TemaDeCor';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { coresDoBloco } from '../cor/origem';
import { abrirSeletor, fecharSeletor } from '../estado/interface';
import { mudarEstilo } from './mudar-bloco';

export function EstiloDoBloco({ bloco: b }: { bloco: Bloco }) {
  const propria = b.estilo?.fundo || b.estilo?.cor ? coresDoBloco(b).fundo : null;
  return <>
    <TituloDeSecao>Estilo do bloco</TituloDeSecao>
    <TemaDeCor atual={b.estilo?.tema ?? ESTILO_PADRAO.tema} corPropria={propria} semFundo={!!b.moldura} aoEscolher={tema => { fecharSeletor(); mudarEstilo(b.id, { tema }); }} aoAbrirSeletor={e => abrirSeletor('fundo', 'bloco', e.currentTarget, 'baixo')} />
  </>;
}
