import { useEffect, useLayoutEffect, useRef } from 'react';
import { rodaR } from '../../nucleo/blocos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco } from '../../nucleo/tipos';
import { Menu } from '../comum/Menu';
import { duplicarBlocos, excluirBlocos, moverUmLugar, podeVirarElemento, salvarBlocoComoElemento } from '../estado/acoes';
import { mudarDocumento } from '../estado/documento';
import { fecharMenu } from '../estado/interface';
import { testarTudo } from '../estado/navegacao';

export const alternarMeiaPagina = (id: string) => mudarDocumento(p => trocarBloco(p, id, b => ({ ...b, largura: b.largura === 'meia' ? 'inteira' : 'meia' })));

/** Espaço entre o menu e a borda da coluna, em px. */
const FOLGA = 12;

export function MenuDoBloco({ bloco }: { bloco: Bloco }) {
  const { id, largura } = bloco;
  const caixa = useRef<HTMLDivElement>(null);
  // Alinhado à direita de um bloco estreito, o menu passaria da borda esquerda da coluna.
  useLayoutEffect(() => {
    const el = caixa.current, coluna = el?.closest('.rd-corpo');
    if (!el || !coluna || typeof ResizeObserver !== 'function') return;
    const encaixar = () => {
      el.style.translate = '';
      const falta = coluna.getBoundingClientRect().left + FOLGA - el.getBoundingClientRect().left;
      if (falta > 0) el.style.translate = `${falta}px`;
    };
    const observador = new ResizeObserver(encaixar);
    encaixar();
    observador.observe(coluna);
    return () => observador.disconnect();
  }, []);
  useEffect(() => {
    caixa.current?.scrollIntoView({ block: 'nearest' });
    // O ⋯ fecha por conta própria: tratá-lo aqui abriria o menu de novo.
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node) && !(e.target as Element).closest('.rd-bloco__acoes')) fecharMenu(); };
    document.addEventListener('pointerdown', fora, true);
    return () => document.removeEventListener('pointerdown', fora, true);
  }, []);
  return (
    <div ref={caixa} className="rd-bloco__menu" onContextMenu={e => { e.preventDefault(); e.stopPropagation(); }}>
      <Menu rotulo="Ações do bloco" aoFechar={fecharMenu} grupos={[
        [rodaR(bloco) && { texto: 'Testar', icone: 'testar', aoEscolher: testarTudo },
          { texto: 'Duplicar', icone: 'duplicar', aoEscolher: () => duplicarBlocos([id]) },
          podeVirarElemento(bloco) && { texto: 'Salvar como elemento', icone: 'salvar', aoEscolher: () => void salvarBlocoComoElemento(id) }],
        [{ texto: 'Mover para cima', icone: 'subir', aoEscolher: () => moverUmLugar(id, -1) },
          { texto: 'Mover para baixo', icone: 'descer', aoEscolher: () => moverUmLugar(id, 1) },
          { texto: largura === 'meia' ? 'Usar página inteira' : 'Usar meia página', icone: 'meia-pagina', aoEscolher: () => alternarMeiaPagina(id) }],
        [{ texto: 'Excluir', icone: 'excluir', apaga: true, aoEscolher: () => excluirBlocos([id]) }],
      ]} />
    </div>
  );
}
