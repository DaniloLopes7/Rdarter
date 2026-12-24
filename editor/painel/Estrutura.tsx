import type { Projeto, Secao } from '../../nucleo/tipos';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { usarCortes, usarErros } from '../estado/problemas';
import { PaginaDaEstrutura } from './PaginaDaEstrutura';

/** Blocos que enchem o painel ao abrir. Os outros entram conforme a lista rola. */
const PRIMEIROS = 40;

/** Lista de blocos por página. Clicar leva até o bloco. */
export function Estrutura({ projeto }: { projeto: Projeto }) {
  const erros = new Set(usarErros()), cortes = new Set(usarCortes().map(c => c.bloco));
  const em = (s: Secao, ids: ReadonlySet<string>) => ids.size ? s.blocos.flatMap(b => ids.has(b.id) ? b.id : []).join(' ') : '';
  let antes = 0;
  return (
    <nav aria-labelledby="rd-estrutura">
      <TituloDeSecao id="rd-estrutura" style={{ marginBottom: 8 }}>Estrutura</TituloDeSecao>
      <div className="rd-estrutura">
        {projeto.secoes.map((secao, i) => {
          const comeca = antes < PRIMEIROS;
          antes += secao.blocos.length;
          return <PaginaDaEstrutura key={secao.id} secao={secao} indice={i} erros={em(secao, erros)} cortes={em(secao, cortes)} comeca={comeca} />;
        })}
      </div>
    </nav>
  );
}
