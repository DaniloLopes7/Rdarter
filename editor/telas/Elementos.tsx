import { useState } from 'react';
import { BarraDoApp } from '../barra/BarraDoApp';
import { CabecalhoLargo } from '../cabecalhos/CabecalhoLargo';
import { Botao } from '../comum/Botao';
import { Busca } from '../comum/Busca';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { AreaDeImportar } from '../elementos/AreaDeImportar';
import { CartaoDeElemento } from '../elementos/CartaoDeElemento';
import '../elementos/elementos.css';
import { FiltrosDeElementos } from '../elementos/FiltrosDeElementos';
import { elementosEmUso, filtrar, type Filtro } from '../elementos/grupos';
import { importar, novoElemento } from '../estado/acoes';
import { usarBiblioteca } from '../estado/biblioteca';
import { usarDocumento } from '../estado/documento';

export default function Elementos() {
  const elementos = usarBiblioteca(s => s.elementos), usados = usarDocumento(s => elementosEmUso(s.projeto)).split(',');
  const [filtro, setFiltro] = useState<Filtro>('todos'), [busca, setBusca] = useState('');
  const visiveis = filtrar(elementos, filtro, busca);
  return <>
    <BarraDoApp />
    <Coluna larga aria-label="Elementos">
      <CabecalhoLargo titulo="Elementos">
        <Botao icone="importar" onClick={() => void importar()}>Importar assets</Botao>
        <Botao variante="principal" icone="mais" onClick={novoElemento}>Criar elemento</Botao>
      </CabecalhoLargo>
      <Corpo tipo="largo">
        <div>
          <div className="rd-biblioteca__topo">
            <FiltrosDeElementos elementos={elementos} atual={filtro} aoMudar={setFiltro} />
            <Busca rotulo="Buscar elemento" valor={busca} aoMudar={setBusca} />
          </div>
          <p role="status" className="rd-biblioteca__nada">{busca.trim() && !visiveis.length ? `Nenhum elemento com “${busca.trim()}”` : ''}</p>
          <div className="rd-biblioteca__grade">
            {visiveis.map(e => <CartaoDeElemento key={e.nome} elemento={e} emUso={usados.includes(e.nome)} />)}
            <AreaDeImportar />
          </div>
        </div>
      </Corpo>
    </Coluna>
  </>;
}
