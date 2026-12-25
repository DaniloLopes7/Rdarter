import { memo, useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import { rodaR, soLivre } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { Conteudo } from '../blocos/Conteudo';
import { classes } from '../comum/classes';
import { usarDocumento } from '../estado/documento';
import { editar, usarInterface } from '../estado/interface';
import { usarResultados } from '../estado/resultados';
import { focarFolha, focarQuandoExistir } from './acoes';
import { medirSempre } from './altura';

/** O bloco sem o lugar na folha: arrastar não muda este objeto, e o conteúdo não é redesenhado. */
function usarConteudo(b: Bloco): Bloco {
  const anterior = useRef(b);
  return useMemo(() => {
    const a = anterior.current, m = b.moldura!, n = a.moldura!;
    const igual = m.largura === n.largura && m.altura === n.altura && m.alturaAutomatica === n.alturaAutomatica
      && [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => ['moldura', 'camada', 'travado', 'grupo'].includes(k) || a[k as keyof Bloco] === b[k as keyof Bloco]);
    return igual ? a : (anterior.current = b);
  }, [b]);
}

const canto = (b: Bloco) => b.tipo === 'imagem' ? b.cantos : b.tipo !== 'forma' ? undefined : b.forma === 'oval' ? '50%' : b.forma === 'linha' ? 0 : b.cantos ?? 10;

/** O editor de texto consome o Esc, e os atalhos gerais não o recebem. */
function sairDoTexto(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !e.isDefaultPrevented() || !(e.target as HTMLElement).isContentEditable) return;
  const folha = e.currentTarget.closest<HTMLElement>('[data-folha]');
  editar(null);
  if (folha) focarFolha(folha.dataset['folha']!);
}

/** A moldura do bloco, em milímetros verdadeiros. É a mesma caixa que o PDF tem, e a folha a reduz por escala. */
export const Moldura = memo(function Moldura({ bloco }: { bloco: Bloco }) {
  const m = bloco.moldura!, caixa = useRef<HTMLDivElement>(null), conteudo = usarConteudo(bloco), editando = usarInterface(s => s.editando === bloco.id);
  const resultado = usarResultados(s => rodaR(bloco) ? s.porBloco[bloco.id] : undefined);
  // O gráfico foi desenhado para esta medida. Até o R desenhar de novo, a imagem antiga estica (seção 9.7).
  const medida = `${m.largura}×${m.alturaAutomatica ? '' : m.altura}`, desenhado = useRef({ resultado, medida });
  if (desenhado.current.resultado !== resultado) desenhado.current = { resultado, medida };
  // Reabrir o mesmo projeto zera as medidas e mantém as molduras: sem a sessão aqui, ninguém mediria de novo.
  const forma = soLivre(bloco.tipo), sessao = usarDocumento(s => s.sessao);
  useLayoutEffect(() => {
    const el = caixa.current?.firstElementChild;
    return el && !forma ? medirSempre(el, bloco.id, m.largura) : undefined;
  }, [bloco.id, m.largura, forma, sessao]);
  useEffect(() => {
    if (editando) focarQuandoExistir(() => { const c = caixa.current; return c?.contains(document.activeElement) ? null : c?.querySelector<HTMLElement>('[contenteditable=true], textarea, input'); }, 25);
  }, [editando]);
  return (
    <div
      ref={caixa} inert={!editando} onKeyDown={sairDoTexto} data-em-edicao={editando ? '' : undefined}
      className={classes('rd-moldura', !m.alturaAutomatica && 'rd-moldura--fixa', desenhado.current.medida !== medida && 'rd-moldura--esticada')}
      style={{ left: `${m.x}mm`, top: `${m.y}mm`, width: `${m.largura}mm`, height: m.alturaAutomatica ? undefined : `${m.altura}mm`, zIndex: bloco.camada ?? 0, opacity: bloco.tipo === 'forma' && bloco.opacidade !== undefined ? bloco.opacidade / 100 : undefined, borderRadius: canto(bloco) }}
    >
      <Conteudo bloco={conteudo} ativo={editando} />
    </div>
  );
});
