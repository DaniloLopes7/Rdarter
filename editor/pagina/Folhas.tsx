import { useLayoutEffect, useState } from 'react';
import { linhasDaPagina } from '../../nucleo/blocos';
import type { Secao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { adicionarPagina } from '../estado/acoes';
import { abrirModelos } from '../estado/modelos-de-pagina';
import { usarDocumento } from '../estado/documento';
import { alturaDaFolha } from '../folhas/altura-estimada';
import { ligarAtalhosDaFolha } from '../livre/atalhos';
import { Folha } from './Folha';

/** Quantas páginas enchem a janela ao abrir. As outras entram conforme a rolagem chega perto delas. */
function primeiras(secoes: readonly Secao[] = []): number {
  let altura = 0, n = 0;
  while (n < secoes.length && altura < window.innerHeight) altura += alturaDaFolha(linhasDaPagina(secoes[n++]!.blocos));
  return n;
}

/** Todas as páginas do documento. Uma mudança redesenha só a folha em que ela aconteceu. */
export function Folhas() {
  const secoes = usarDocumento(s => s.projeto?.secoes), [comecam] = useState(() => primeiras(secoes)), temLivre = !!secoes?.some(s => s.modo === 'livre');
  // Aqui, e não na página livre: colar vale no documento todo, com ela perto ou longe.
  useLayoutEffect(() => temLivre ? ligarAtalhosDaFolha() : undefined, [temLivre]);
  if (!secoes) return null;
  return <>
    {secoes.map((secao, i) => <Folha key={secao.id} secao={secao} indice={i} total={secoes.length} comeca={i < comecam} />)}
    <div className="rd-adicionar-pagina">
      <button type="button" onClick={() => adicionarPagina('fluxo')}><Icone nome="mais" tamanho={17} />Página em fluxo</button>
      <button type="button" onClick={() => adicionarPagina('livre')}><Icone nome="mais" tamanho={17} />Página livre</button>
      <button type="button" onClick={abrirModelos}><Icone nome="modelo" tamanho={17} />Página de um modelo</button>
    </div>
  </>;
}
