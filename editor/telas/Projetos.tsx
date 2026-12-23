import { useEffect, useMemo } from 'react';
import { BarraDoApp } from '../barra/BarraDoApp';
import { CabecalhoLargo } from '../cabecalhos/CabecalhoLargo';
import { Botao } from '../comum/Botao';
import { Coluna } from '../comum/Coluna';
import { Corpo } from '../comum/Corpo';
import { Faixa } from '../comum/Faixa';
import { usarConfiguracoes } from '../estado/configuracoes';
import { abrirArquivo, criarProjeto } from '../estado/navegacao';
import { carregarProjetos, usarProjetos } from '../estado/projetos';
import { Destaque } from '../projetos/Destaque';
import { ListaDeProjetos } from '../projetos/ListaDeProjetos';
import { Modelos } from '../projetos/Modelos';
import { modelosProntos } from '../projetos/modelos-prontos';
import { usarAberto } from '../projetos/usarAberto';
import './projetos.css';

export default function Projetos() {
  const doDisco = usarProjetos(s => s.lista), falha = usarProjetos(s => s.falha), recente = usarConfiguracoes(s => s.recentes[0]);
  useEffect(() => { void carregarProjetos(); }, []);
  const aberto = usarAberto();
  const lista = useMemo(() => doDisco?.map(p => p.pasta === aberto?.pasta ? aberto : p), [doDisco, aberto]);
  const destaque = lista && (aberto ?? lista.find(p => p.pasta === recente) ?? lista[0]);
  return <>
    <BarraDoApp />
    <Coluna larga aria-label="Projetos">
      <CabecalhoLargo titulo="Projetos">
        <Botao title="Abre um projeto do RDarter ou cria um a partir de .R, .Rmd e .qmd" icone="projetos" onClick={() => void abrirArquivo()}>Abrir arquivo</Botao>
        <Botao variante="principal" icone="mais" onClick={() => void criarProjeto(modelosProntos[0]!.criar())}>Novo documento</Botao>
      </CabecalhoLargo>
      <Corpo tipo="largo">
        <div className="rd-tela-de-projetos">
          {falha && <Faixa tom="erro" botao="Tentar de novo" aoClicar={() => void carregarProjetos()}>{falha}</Faixa>}
          {destaque && <Destaque projeto={destaque} />}
          {(lista || falha) && <Modelos />}
          {lista && lista.length > 0 && <ListaDeProjetos projetos={lista} />}
        </div>
      </Corpo>
    </Coluna>
  </>;
}
