import { useRef, useState } from 'react';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { Icone } from '../comum/Icone';
import { usarDocumento } from '../estado/documento';
import { fecharRecentes } from '../estado/interface';
import { abrirProjeto } from '../estado/navegacao';
import { ProjetoRecente } from '../projetos/ProjetoRecente';
import { filtrarPorTitulo } from '../projetos/resumo';
import { usarRecentes } from '../projetos/usarAberto';
import { usarFocoPreso } from './usarFocoPreso';
import './recentes.css';

/** Fecha antes de abrir: a pergunta sobre confiar no projeto precisa da tela. */
const abrir = (pasta: string) => { fecharRecentes(); void abrirProjeto(pasta); };

export default function TodosOsRecentes() {
  const caixa = useRef<HTMLDivElement>(null), [busca, setBusca] = useState(''), recentes = usarRecentes(), achados = filtrarPorTitulo(recentes, busca), pasta = usarDocumento(s => s.pasta);
  usarFocoPreso(caixa);
  return (
    <div className="rd-veu" onClick={e => { if (e.target === e.currentTarget) fecharRecentes(); }}>
      <div ref={caixa} tabIndex={-1} className="rd-todos-os-recentes" role="dialog" aria-modal="true" aria-labelledby="recentes-titulo">
        <div className="rd-todos-os-recentes__topo">
          <h2 id="recentes-titulo">Recentes</h2>
          <BotaoDeIcone icone="fechar" nome="Fechar" onClick={fecharRecentes} />
        </div>
        <label className="rd-busca"><Icone nome="buscar" tamanho={18} /><input data-foco="" className="rd-entrada" type="search" aria-label="Buscar nos recentes" placeholder="Buscar nos recentes" value={busca} onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && achados[0]) { e.preventDefault(); abrir(achados[0].pasta); } }} /></label>
        <ul className="rd-todos-os-recentes__lista">{achados.map(p => <li key={p.pasta}><ProjetoRecente grande projeto={p} aberto={p.pasta === pasta} aoAbrir={abrir} /></li>)}</ul>
        <p role="status">{achados.length ? '' : `Nenhum documento recente com “${busca.trim()}”.`}</p>
      </div>
    </div>
  );
}
