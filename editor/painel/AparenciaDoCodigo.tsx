import { temCodigo } from '../../nucleo/elemento';
import type { BlocoCodigo, ElementoHtml } from '../../nucleo/tipos';
import { AtualizarElemento } from '../blocos/AtualizarElemento';
import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { Campo } from '../comum/Campo';
import { Separador } from '../comum/Separador';
import { novaCaixaDeCodigo, porCaixa } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { CamposDoBloco } from './CamposDoBloco';
import { mudarBloco } from './mudar-bloco';

const APARENCIAS = [{ valor: 'simples', rotulo: 'Simples' }, { valor: 'cartao', rotulo: 'Cartão' }, { valor: 'caixa', rotulo: 'Minha caixa' }] as const;
const ehCaixa = (e: { tipo: string }): e is ElementoHtml => e.tipo === 'html' && temCodigo((e as ElementoHtml).html);

/** Como o código aparece no documento: simples, no cartão pronto ou em uma caixa feita em Criar elemento. */
export function AparenciaDoCodigo({ bloco: b }: { bloco: BlocoCodigo }) {
  const elementos = usarBiblioteca(s => s.elementos), caixas = elementos.filter(ehCaixa), atual = b.caixa ? 'caixa' : b.aparencia ?? 'simples';
  return <>
    <Alternador rotulo="Aparência do código" esticado className="rd-painel__alternador rd-painel__aparencia" valor={atual} opcoes={APARENCIAS} aoMudar={a => a === 'caixa' ? caixas[0] ? porCaixa(b.id, caixas[0]) : novaCaixaDeCodigo(b.id) : mudarBloco(b.id, { aparencia: a === 'cartao' ? a : undefined, caixa: undefined })} />
    {atual === 'cartao' && <Campo nome="Título do cartão" valor={b.titulo ?? ''} placeholder="O que este código faz" data-desfazer-do-app="" aoMudar={titulo => mudarBloco(b.id, { titulo: titulo || undefined }, 'titulo')} />}
    {b.caixa && <>
      <label className="rd-campo rd-painel__caixa"><span className="rd-campo__topo">Caixa</span>
        <select className="rd-entrada" value={b.caixa.modelo} onChange={e => { const nova = caixas.find(q => q.nome === e.target.value); if (nova) porCaixa(b.id, nova); }}>
          {!caixas.some(q => q.nome === b.caixa!.modelo) && <option value={b.caixa.modelo}>A deste documento</option>}
          {caixas.map(q => <option key={q.nome} value={q.nome}>{q.rotulo}</option>)}
        </select>
      </label>
      <Separador />
      <CamposDoBloco bloco={b} />
      <AtualizarElemento bloco={b} />
      <Botao className="rd-painel__inteiro" icone="mais" onClick={() => novaCaixaDeCodigo(b.id)}>Criar outra caixa</Botao>
    </>}
  </>;
}
