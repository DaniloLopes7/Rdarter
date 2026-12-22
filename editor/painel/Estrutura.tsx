import { rotuloDoBloco } from '../../nucleo/blocos';
import type { Bloco, Elemento, Projeto, Secao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { ItemDaLista } from '../comum/ItemDaLista';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { usarBiblioteca } from '../estado/biblioteca';
import { mostrarBloco } from '../estado/navegacao';
import { usarCortes, usarErros } from '../estado/problemas';
import { ehTitulo, iconeDoBloco } from '../pagina/icone-do-bloco';

/** Na página livre, a lista segue o lugar na folha: de cima para baixo e da esquerda para a direita. */
const naOrdemDaFolha = ({ modo, blocos }: Secao): readonly Bloco[] => modo === 'livre' ? [...blocos].sort((a, b) => a.moldura!.y - b.moldura!.y || a.moldura!.x - b.moldura!.x) : blocos;

/** Lista de blocos por página. Clicar leva até o bloco. */
export function Estrutura({ projeto }: { projeto: Projeto }) {
  const elementos = usarBiblioteca(s => s.elementos), erros = new Set(usarErros()), cortes = new Set(usarCortes().map(c => c.bloco));
  return (
    <nav aria-labelledby="rd-estrutura">
      <TituloDeSecao id="rd-estrutura" style={{ marginBottom: 8 }}>Estrutura</TituloDeSecao>
      <div className="rd-estrutura">
        {projeto.secoes.map((secao, i) => (
          <div key={secao.id}>
            {(i > 0 || secao.modo === 'livre') && <h3 className="rd-estrutura__pagina">Página {i + 1}{secao.modo === 'livre' && ', livre'}</h3>}
            {naOrdemDaFolha(secao).map(b => {
              const erro = erros.has(b.id), rotulo = rotuloDoBloco(b, elementos as Elemento[]) || 'Código vazio';
              const fim = erro ? <span className="rd-estrutura__erro" role="img" aria-label="Com erro"><Icone nome="erro" tamanho={16} /></span>
                : cortes.has(b.id) ? <span className="rd-estrutura__corte" role="img" aria-label="Com aviso"><Icone nome="erro" tamanho={16} /></span> : undefined;
              return <ItemDaLista key={b.id} tipo="estrutura" icone={ehTitulo(b) ? 'titulo' : iconeDoBloco(b)} texto={rotulo} title={rotulo} codigo={b.tipo === 'codigo'} erro={erro} fim={fim} style={ehTitulo(b) ? { fontWeight: 500, ...(!erro && { color: 'var(--tinta)' }) } : undefined} onClick={() => mostrarBloco(b.id)} />;
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
