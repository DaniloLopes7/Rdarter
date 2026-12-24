import { memo, useMemo, type MouseEvent, type Ref } from 'react';
import type { Bloco } from '../../nucleo/tipos';
import { classes } from '../comum/classes';
import './blocos.css';
import { CartaoDeCodigo } from './CartaoDeCodigo';
import { Codigo } from './Codigo';
import { Elemento } from './Elemento';
import { Forma } from './Forma';
import { Imagem } from './Imagem';
import { Item } from './Item';
import { Tabela } from './Tabela';
import { guardarEntrada } from './entrada';
import { Texto } from './Texto';
import { estiloDaCaixa } from './estilo';

interface Props {
  bloco: Bloco;
  /** Monta o editor do texto, da tabela ou do código. Sem ele, o conteúdo é HTML parado, com a mesma medida. */
  ativo?: boolean;
  /** A caixa que o PDF também tem. Sirva-se dela para medir a altura natural. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Conteúdo de qualquer bloco, com o estilo dele. Serve à página em fluxo e à moldura da página livre:
 * o bloco que tem `moldura` ocupa a altura dela e aplica a `escala`.
 */
export const Conteudo = memo(function Conteudo({ bloco, ativo = false, ref }: Props) {
  const estilo = useMemo(() => estiloDaCaixa(bloco), [bloco]), livre = !!bloco.moldura;
  if (bloco.tipo === 'forma') return <Forma bloco={bloco} />;
  if (bloco.tipo === 'codigo' && (bloco.aparencia || bloco.caixa) && !ativo) return <div ref={ref} id={`conteudo-${bloco.id}`} className={classes('rd-caixa', livre && 'rd-caixa--livre')} style={bloco.escala && bloco.escala < 1 ? { zoom: bloco.escala } : undefined}><CartaoDeCodigo bloco={bloco} /></div>;
  const noRecuo = ({ target, currentTarget: caixa, clientX, clientY }: MouseEvent) => {
    const dentro = caixa.firstElementChild;
    if (target !== caixa || !dentro || (bloco.tipo !== 'texto' && bloco.tipo !== 'codigo')) return;
    if (ativo) caixa.querySelector<HTMLElement>('[contenteditable=true]')?.focus();
    else guardarEntrada(bloco.id, { clientX, clientY, currentTarget: dentro });
  };
  return (
    <div ref={ref} onClick={noRecuo} id={`conteudo-${bloco.id}`} className={classes('rd-caixa', livre && 'rd-caixa--livre')} style={bloco.escala && bloco.escala < 1 ? { ...estilo, zoom: bloco.escala } : estilo}>
      {bloco.tipo === 'texto' ? <Texto bloco={bloco} ativo={ativo} />
        : bloco.tipo === 'codigo' ? <Codigo bloco={bloco} ativo={ativo} />
          : bloco.tipo === 'tabela' ? <Tabela bloco={bloco} ativo={ativo} />
            : bloco.tipo === 'imagem' ? <Imagem bloco={bloco} />
              : bloco.tipo === 'item' ? <Item bloco={bloco} ativo={ativo} />
                : <Elemento bloco={bloco} preencherMoldura={livre && !bloco.moldura!.alturaAutomatica} />}
    </div>
  );
});
