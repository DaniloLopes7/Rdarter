import { Fragment } from 'react';
import { PECAS, type GrupoDePecas } from '../../nucleo/pecas';
import type { NomeDeIcone } from '../comum/Icone';
import { ItemDaLista } from '../comum/ItemDaLista';
import { acrescentarPeca } from '../estado/quadro';
import { cliqueDeArraste, trazerPeca } from './gestos-do-quadro';
import { PecaNoMouse } from './PecaNoMouse';

const GRUPOS: readonly GrupoDePecas[] = ['Texto', 'Relatório', 'Código', 'Formas'];

/** Arrastar põe a peça no ponto escolhido. Clique ou Enter põe abaixo da última. */
export function PecasProntas() {
  return <>
    <h2 className="rd-titulo-lateral rd-titulo-lateral--pecas">Inserir no elemento</h2>
    <p className="rd-pecas-prontas__ajuda">Arraste para a prévia ou clique.</p>
    {GRUPOS.map(g => (
      <Fragment key={g}>
        <h3 className="rd-pecas-prontas__grupo">{g}</h3>
        {PECAS.filter(p => p.grupo === g).map(p => <ItemDaLista key={p.nome} tipo="elemento" className="rd-pecas-prontas__item" icone={p.icone as NomeDeIcone} texto={p.nome} onPointerDown={e => trazerPeca(e, p)} onClick={() => { if (!cliqueDeArraste()) acrescentarPeca(p); }} />)}
      </Fragment>
    ))}
    <div className="rd-dica-lateral"><strong>Campos</strong>No HTML, <code>{'{{nome}}'}</code> cria um campo que muda a cada uso.</div>
    <PecaNoMouse />
  </>;
}
