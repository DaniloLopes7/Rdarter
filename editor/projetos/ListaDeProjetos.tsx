import { useState } from 'react';
import type { ResumoDeProjeto } from '../../nucleo/contrato';
import { Busca } from '../comum/Busca';
import { LinhaDoProjeto } from './LinhaDoProjeto';
import { filtrarPorTitulo } from './resumo';

/** Com até este número, a lista cabe na vista e a busca só ocuparia lugar. */
export const PROJETOS_SEM_BUSCA = 8;

export function ListaDeProjetos({ projetos }: { projetos: readonly ResumoDeProjeto[] }) {
  const [busca, setBusca] = useState(''), comBusca = projetos.length > PROJETOS_SEM_BUSCA, visiveis = comBusca ? filtrarPorTitulo(projetos, busca) : projetos;
  return (
    <section aria-labelledby="todos-os-projetos">
      <div className="rd-projetos__topo">
        <h2 id="todos-os-projetos" className="rd-titulo-secao">Todos os projetos</h2>
        {comBusca && <Busca rotulo="Buscar projeto" valor={busca} aoMudar={setBusca} />}
      </div>
      {visiveis.length
        ? <ul className="rd-cartao rd-projetos">{visiveis.map(p => <LinhaDoProjeto key={p.pasta} projeto={p} />)}</ul>
        : <p className="rd-projetos__nada" role="status">Nenhum projeto com “{busca.trim()}”</p>}
    </section>
  );
}
