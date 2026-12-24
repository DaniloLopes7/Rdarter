import { memo, useRef } from 'react';
import { rotuloDoBloco } from '../../nucleo/blocos';
import type { Bloco, Elemento, Secao } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { ItemDaLista } from '../comum/ItemDaLista';
import { usarBiblioteca } from '../estado/biblioteca';
import { mostrarBloco } from '../estado/navegacao';
import { usarAltura } from '../folhas/usarAltura';
import { usarPerto } from '../folhas/usarPerto';
import { ehTitulo, iconeDoBloco } from '../pagina/icone-do-bloco';

/** Só guarda o lugar até a primeira medida, em px. */
const ALTURA_DO_ITEM = 40, ALTURA_DO_TITULO = 40;

/** Na página livre, a lista segue o lugar na folha: de cima para baixo e da esquerda para a direita. */
const naOrdemDaFolha = ({ modo, blocos }: Secao): readonly Bloco[] => modo === 'livre' ? [...blocos].sort((a, b) => a.moldura!.y - b.moldura!.y || a.moldura!.x - b.moldura!.x) : blocos;

interface Props { secao: Secao; indice: number; /** Ids separados por espaço: um texto igual não redesenha a lista. */ erros: string; cortes: string; comeca: boolean }

/** Os blocos de uma página, na lista do painel. */
export const PaginaDaEstrutura = memo(function PaginaDaEstrutura({ secao, indice, erros, cortes, comeca }: Props) {
  const caixa = useRef<HTMLDivElement>(null), perto = usarPerto(caixa, comeca), altura = usarAltura(() => caixa.current, perto);
  const elementos = usarBiblioteca(s => s.elementos), comErro = erros.split(' '), comCorte = cortes.split(' '), titulo = indice > 0 || secao.modo === 'livre';
  return (
    <div ref={caixa} style={perto ? undefined : { height: altura.current || Number(titulo) * ALTURA_DO_TITULO + secao.blocos.length * ALTURA_DO_ITEM }}>
      {perto && titulo && <h3 className="rd-estrutura__pagina">Página {indice + 1}{secao.modo === 'livre' && ', livre'}</h3>}
      {perto && naOrdemDaFolha(secao).map(b => {
        const erro = comErro.includes(b.id), rotulo = rotuloDoBloco(b, elementos as Elemento[]) || 'Código vazio';
        const fim = erro ? <span className="rd-estrutura__erro" role="img" aria-label="Com erro"><Icone nome="erro" tamanho={16} /></span>
          : comCorte.includes(b.id) ? <span className="rd-estrutura__corte" role="img" aria-label="Com aviso"><Icone nome="erro" tamanho={16} /></span> : undefined;
        return <ItemDaLista key={b.id} tipo="estrutura" icone={ehTitulo(b) ? 'titulo' : iconeDoBloco(b)} texto={rotulo} title={rotulo} codigo={b.tipo === 'codigo'} erro={erro} fim={fim} style={ehTitulo(b) ? { fontWeight: 500, ...(!erro && { color: 'var(--tinta)' }) } : undefined} onClick={() => mostrarBloco(b.id)} />;
      })}
    </div>
  );
});
