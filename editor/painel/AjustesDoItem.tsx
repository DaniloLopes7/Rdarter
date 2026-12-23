import { Fragment, useId } from 'react';
import { lerFuncao, valorDoAjuste, type Ajuste } from '../../nucleo/item';
import type { ValorDeAjuste } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { Campo } from '../comum/Campo';
import { Chave } from '../comum/Chave';
import { abrirSeletor } from '../estado/interface';
import { sortear } from '../estado/modelos-de-pagina';
import { NumeroDoAjuste } from './NumeroDoAjuste';

interface Props {
  r: string;
  valores: Readonly<Record<string, ValorDeAjuste>>;
  /** Sugestões para o ajuste que pede uma variável. */
  variaveis: readonly string[];
  /** O item está na tela de criação, e não no documento. */
  doRascunho?: boolean;
  aoMudar: (nome: string, valor: ValorDeAjuste) => void;
}

/** Um controle para cada parâmetro da função. */
export function AjustesDoItem({ r, valores, variaveis, doRascunho, aoMudar }: Props) {
  const base = useId(), lista = (lerFuncao(r)?.ajustes ?? []).filter(a => a.tipo !== 'medida');
  const controle = (a: Ajuste, id: string | undefined) => {
    const valor = valorDoAjuste(a, valores), mudar = (v: ValorDeAjuste) => aoMudar(a.nome, v), rotulo = `${base}${a.nome}`;
    switch (a.tipo) {
      case 'cor': return <div className="rd-ajuste"><span>{a.rotulo}</span><button type="button" id={id} className="rd-ajuste__cor" aria-label={`Escolher cor: ${a.rotulo}`} style={{ background: String(valor) }} onClick={e => abrirSeletor('texto', 'ajuste', e.currentTarget, 'baixo', false, undefined, { ajuste: a.nome, doRascunho })} /></div>;
      case 'chave': return <div className="rd-ajuste"><span id={rotulo}>{a.rotulo}</span><Chave ligada={valor === true} rotuladaPor={rotulo} tamanho="media" aoMudar={mudar} /></div>;
      case 'lista': return <label className="rd-campo"><span className="rd-campo__topo">{a.rotulo}</span><select id={id} className="rd-entrada" value={String(valor)} onChange={e => mudar(e.target.value)}>{a.opcoes.map(o => <option key={o}>{o}</option>)}</select></label>;
      case 'numero': return a.nome !== 'sorteio' ? <NumeroDoAjuste ajuste={a} id={id} valor={Number(valor)} aoMudar={mudar} />
        : <div className="rd-ajuste__sorteio"><NumeroDoAjuste ajuste={{ ...a, minimo: undefined }} id={id} valor={Number(valor)} aoMudar={mudar} /><Botao grande onClick={() => mudar(sortear())}>Gerar outro</Botao></div>;
      case 'texto': return !a.longo ? <Campo id={id} nome={a.rotulo} valor={String(valor)} data-desfazer-do-app="" aoMudar={mudar} />
        : <label className="rd-campo"><span className="rd-campo__topo">{a.rotulo}</span><textarea id={id} className="rd-entrada" value={String(valor)} data-desfazer-do-app="" onChange={e => mudar(e.target.value)} /></label>;
      case 'variavel': return <><Campo id={id} nome={a.rotulo} valor={String(valor)} placeholder="Nome da variável" list={`${rotulo}-lista`} autoComplete="off" spellCheck={false} data-desfazer-do-app="" aoMudar={mudar} /><datalist id={`${rotulo}-lista`}>{variaveis.map(v => <option key={v} value={v} />)}</datalist></>;
      default: return null;
    }
  };
  if (!lista.length) return <p className="rd-painel__ajuda">Este item não tem ajustes.</p>;
  return <div className="rd-ajustes-do-item">{lista.map((a, i) => <Fragment key={a.nome}>{controle(a, i || doRascunho ? undefined : 'editar-aqui')}</Fragment>)}</div>;
}
