import { ESTILO_PADRAO } from '../../nucleo/blocos';
import type { BlocoCodigo } from '../../nucleo/tipos';
import { LIMITES } from '../blocos/mensagens-do-r';
import { Alternador } from '../comum/Alternador';
import { Campo } from '../comum/Campo';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { duplicarBlocos, salvarBlocoComoElemento } from '../estado/acoes';
import { testarTudo } from '../estado/navegacao';
import { LetraDoBloco } from './LetraDoBloco';
import { mudarBloco, mudarEstilo } from './mudar-bloco';

const OPCOES = LIMITES.map(l => ({ valor: String(l.valor), rotulo: l.rotulo }));
const SAIDAS = [['mostrarCodigo', 'Código', 'ver'], ['mostrarResultado', 'Resultado', 'resultado'], ['executar', 'Executar', 'executar']] as const;

const APARENCIAS = [{ valor: 'simples', rotulo: 'Simples' }, { valor: 'cartao', rotulo: 'Cartão' }] as const;

export function PropriedadesDoCodigo({ bloco: b }: { bloco: BlocoCodigo }) {
  const e = { ...ESTILO_PADRAO, ...b.estilo };
  return <>
    <TituloDeSecao>Código R</TituloDeSecao>
    <Ferramentas>
      <LetraDoBloco letra="R" fonte="var(--font-codigo)" rotulo="Tempo limite" valor={String(b.tempoLimite ?? 10)} opcoes={OPCOES} aoMudar={v => mudarBloco(b.id, { tempoLimite: Number(v) })} />
      <Ferramenta nome="Testar" icone="testar" aoClicar={testarTudo} />
      {b.moldura ? <Ferramenta nome="Salvar" icone="salvar" rotulo="Salvar como elemento" aoClicar={() => void salvarBlocoComoElemento(b.id)} /> : <Ferramenta nome="Duplicar" icone="duplicar" aoClicar={() => duplicarBlocos([b.id])} />}
      <Deslizante nome="Tamanho" icone="tamanho" minimo={10} maximo={24} valor={e.tamanhoCodigo} esticado style={{ gridColumn: 4, gridRow: '2 / 4' }} aoMudar={tamanhoCodigo => mudarEstilo(b.id, { tamanhoCodigo }, 'tamanho')} />
      <Deslizante nome="Margem" icone="entrelinha" minimo={0} maximo={40} valor={e.recuo} esticado style={{ gridColumn: 5, gridRow: '2 / 4' }} aoMudar={recuo => mudarEstilo(b.id, { recuo }, 'recuo')} />
      {SAIDAS.map(([campo, nome, icone]) => <Ferramenta key={campo} nome={nome} icone={icone} linha={3} ligada={b[campo] !== false} aoClicar={() => mudarBloco(b.id, { [campo]: b[campo] === false })} />)}
    </Ferramentas>
    <Alternador rotulo="Aparência do código" esticado className="rd-painel__alternador rd-painel__aparencia" valor={b.aparencia ?? 'simples'} opcoes={APARENCIAS} aoMudar={a => mudarBloco(b.id, { aparencia: a === 'cartao' ? a : undefined })} />
    {b.aparencia && <Campo nome="Título do cartão" valor={b.titulo ?? ''} placeholder="O que este código faz" data-desfazer-do-app="" aoMudar={titulo => mudarBloco(b.id, { titulo: titulo || undefined }, 'titulo')} />}
  </>;
}
