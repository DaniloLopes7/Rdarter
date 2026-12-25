import { memo, type CSSProperties } from 'react';
import type { Secao } from '../../nucleo/tipos';
import { classes } from '../comum/classes';
import { Reticencias } from '../comum/Reticencias';
import { usarInterface } from '../estado/interface';
import { usarMedidas } from '../estado/medidas';
import { editarBloco, uniao } from './acoes';
import { caixaDe, lugar, type Papel } from './caixa';
import { usarGesto } from './gesto';
import { puxarAlca, type Alca } from './gestos';
import { MenuDaFolha } from './MenuDaFolha';
import { MenuDaPagina } from './MenuDaPagina';
import { MenuDoBloco } from './MenuDoBloco';
import { abrirMenuNaFolha } from './menu';

const ALCAS: (Alca & { cursor: string; classe: string })[] = [
  { x: -1, y: -1, cursor: 'nwse-resize', classe: 'canto' }, { x: 0, y: -1, cursor: 'ns-resize', classe: 'topo' }, { x: 1, y: -1, cursor: 'nesw-resize', classe: 'canto' }, { x: 1, y: 0, cursor: 'ew-resize', classe: 'direita' },
  { x: 1, y: 1, cursor: 'nwse-resize', classe: 'canto' }, { x: 0, y: 1, cursor: 'ns-resize', classe: 'base' }, { x: -1, y: 1, cursor: 'nesw-resize', classe: 'canto' }, { x: -1, y: 0, cursor: 'ew-resize', classe: 'esquerda' },
];
const PEQUENO = 30, ESPACO_DO_BOTAO = 39;

/** Contorno, alças, botão ⋯ e menu do que está selecionado nesta página. */
export const Selecao = memo(function Selecao({ secao, papel, pxPorMm }: { secao: Secao; papel: Papel; pxPorMm: number }) {
  const selecao = usarInterface(s => s.selecao), editando = usarInterface(s => s.editando), menu = usarInterface(s => s.menu), alturas = usarMedidas(s => s.alturas);
  const gesto = usarGesto(s => s.gesto?.secao === secao.id ? s.gesto.tipo : null);
  const blocos = secao.blocos.filter(b => selecao.includes(b.id)), um = blocos.length === 1 ? blocos[0]! : null;
  const daPagina = menu?.tipo === 'bloco' && menu.id === secao.id;
  if (!blocos.length) return daPagina ? <MenuDaFolha x={menu.x ?? 4} y={menu.y ?? 4}><MenuDaPagina secao={secao} /></MenuDaFolha> : null;
  const caixas = blocos.map(b => caixaDe(b, alturas)), U = uniao(caixas);
  const linha = um?.tipo === 'forma' && um.forma === 'linha', baixo = U.altura * pxPorMm < PEQUENO, estreito = U.largura * pxPorMm < PEQUENO;
  const mostra = ({ x, y }: Alca) => linha ? (U.largura >= U.altura ? !y : !x) : baixo && estreito ? x > 0 && y > 0 : baixo || estreito ? !(x && y) : true;
  const alcas = um && !um.travado && editando !== um.id && (!gesto || gesto === 'redimensionar') ? ALCAS.filter(mostra) : [];
  const ponto = (x: number, y: number): CSSProperties => { const { left, top } = lugar({ x, y, largura: 0, altura: 0 }, papel); return { left, top }; };
  const comMenu = menu?.tipo === 'bloco' && selecao.includes(menu.id);
  return (
    <>
      {blocos.map((b, i) => <div key={b.id} className={classes('rd-selecao', b.travado && 'rd-selecao--travada', !um && 'rd-selecao--fina')} style={lugar(caixas[i]!, papel)} />)}
      {!um && <div className="rd-selecao" style={lugar(U, papel)} />}
      {alcas.map(({ cursor, classe, ...alca }) => (
        <span
          key={`${alca.x}${alca.y}`} className={`rd-alca rd-alca--${classe}`} data-alca={`${alca.x},${alca.y}`} style={{ ...ponto(U.x + U.largura * (alca.x + 1) / 2, U.y + U.altura * (alca.y + 1) / 2), cursor }}
          onPointerDown={e => { e.preventDefault(); puxarAlca(e, um!.id, secao.id, alca); }}
          // Em um texto de uma linha, as alças cobrem o meio do bloco e recebem o segundo clique.
          onDoubleClick={e => { e.stopPropagation(); editarBloco(um!); }}
        />
      ))}
      {!gesto && !comMenu && editando !== selecao[0] && (
        // No alto da folha não há espaço acima do bloco: o botão entra nele, e não cobre a barra da página.
        <button
          type="button" className={classes('rd-livre__mais', U.y * pxPorMm < ESPACO_DO_BOTAO - 11 && U.altura * pxPorMm > ESPACO_DO_BOTAO && 'rd-livre__mais--dentro')} aria-label="Ações do bloco" title="Ações" style={ponto(U.x + U.largura, U.y)}
          onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); abrirMenuNaFolha(e, blocos[0]!.id); }}
        ><Reticencias /></button>
      )}
      {comMenu && <MenuDaFolha x={menu.x ?? 4} y={menu.y ?? 4}><MenuDoBloco blocos={blocos} secao={secao.id} /></MenuDaFolha>}
    </>
  );
});
