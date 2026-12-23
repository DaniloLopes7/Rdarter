import { useEffect } from 'react';
import { usarDocumento } from '../estado/documento';
import { abrirRecentes } from '../estado/interface';
import { abrirProjeto } from '../estado/navegacao';
import { carregarProjetos, usarProjetos } from '../estado/projetos';
import { RECENTES_NA_BARRA } from '../estado/recentes';
import { ProjetoRecente } from '../projetos/ProjetoRecente';
import { usarRecentes } from '../projetos/usarAberto';

const abrir = (pasta: string) => void abrirProjeto(pasta);

export function Recentes() {
  const recentes = usarRecentes(), pasta = usarDocumento(s => s.pasta);
  // A tela Projetos lê a lista por conta própria. Elementos e Configurações podem ser a primeira tela a precisar dela.
  useEffect(() => { if (!usarProjetos.getState().lista) void carregarProjetos(); }, []);
  if (!recentes.length) return null;
  return <>
    <div className="rd-lateral__topo">
      <h2 className="rd-titulo-lateral">Recentes</h2>
      {recentes.length > RECENTES_NA_BARRA && <button type="button" className="rd-ligacao" aria-haspopup="dialog" aria-label="Ver todos os recentes" onClick={abrirRecentes}>Ver todos</button>}
    </div>
    {recentes.slice(0, RECENTES_NA_BARRA).map(p => <ProjetoRecente key={p.pasta} projeto={p} aberto={p.pasta === pasta} aoAbrir={abrir} />)}
  </>;
}
