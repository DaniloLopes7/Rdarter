import { memo, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { areaLivre, dimensoes, temRodape } from '../../nucleo/livre';
import type { Secao } from '../../nucleo/tipos';
import { classes } from '../comum/classes';
import { usarDocumento } from '../estado/documento';
import { selecionar, usarInterface } from '../estado/interface';
import { usarCortes, usarErros, usarSemTeste } from '../estado/problemas';
import { PX_POR_MM } from '../folhas/documento-em-sombra';
import type { LugarDoArraste } from '../pagina/arraste';
import { Escudo } from './Escudo';
import { MarcasDoGesto } from './MarcasDoGesto';
import { Moldura } from './Moldura';
import { Selecao } from './Selecao';
import { usarGesto } from './gesto';
import { laco } from './gestos';
import { ligarAtalhosDaFolha } from './atalhos';
import { abrirMenuNaFolha } from './menu';
import './livre.css';

/** A folha na proporção do papel. O conteúdo tem o tamanho verdadeiro e é reduzido por escala: a linha quebra onde quebra no PDF. */
export const PaginaLivre = memo(function PaginaLivre({ secao, indice, total }: { secao: Secao; indice: number; total: number }) {
  const pagina = usarDocumento(s => s.projeto!.pagina), titulo = usarDocumento(s => s.projeto!.titulo), zoom = usarInterface(s => s.zoomDaFolha), grade = usarInterface(s => s.grade);
  const gesto = usarGesto(s => !!s.gesto), erros = usarErros(), cortes = usarCortes(), semTeste = usarSemTeste();
  const [folha, setFolha] = useState<HTMLElement | null>(null), [largura, setLargura] = useState(0);
  const { setNodeRef } = useDroppable({ id: `pagina:${secao.id}`, data: { tipo: 'livre', secao: secao.id } satisfies LugarDoArraste });
  const prender = useCallback((el: HTMLElement | null) => { setNodeRef(el); setFolha(el); }, [setNodeRef]);
  useLayoutEffect(() => {
    if (!folha) return;
    const medir = () => setLargura(folha.clientWidth), o = new ResizeObserver(medir);
    medir();
    o.observe(folha);
    return () => o.disconnect();
  }, [folha]);
  useLayoutEffect(() => ligarAtalhosDaFolha(), []);

  const papel = useMemo(() => dimensoes(pagina), [pagina]), util = areaLivre(pagina, secao).altura, pxPorMm = largura / papel.largura;
  const emCamadas = useMemo(() => [...secao.blocos].sort((a, b) => (a.camada ?? 0) - (b.camada ?? 0)), [secao.blocos]);
  const rodape = temRodape(pagina, secao) ? pagina.rodape : null, { margemVertical: v, margemLateral: l } = pagina;
  const esquerda = rodape && [rodape.titulo && titulo, rodape.data && new Date().toLocaleDateString('pt-BR')].filter(Boolean).join(', ');
  return (
    <div
      ref={prender} data-folha={secao.id} tabIndex={-1} role="group" aria-label={`Página ${indice + 1}, livre`}
      className={classes('rd-folha', 'rd-livre', gesto && 'rd-livre--em-gesto')}
      style={{ width: `calc(min(100%, var(--largura-folha)) * ${zoom})`, aspectRatio: `${papel.largura} / ${papel.altura}` }}
      onPointerDown={e => { if (!(e.target as Element).closest('[data-em-edicao]')) laco(e, secao.id); }}
      onContextMenu={e => { if ((e.target as Element).closest('[data-em-edicao]')) return; e.preventDefault(); selecionar([], secao.id); abrirMenuNaFolha(e, secao.id); }}
    >
      <div className="rd-livre__papel" style={{ background: secao.fundo ?? pagina.fundo }}>
        {grade && <div className="rd-livre__grade" style={{ backgroundSize: `${5 / papel.largura * 100}% ${5 / papel.altura * 100}%` }} />}
        <div className="rd-livre__real" style={{ width: `${papel.largura}mm`, height: `${papel.altura}mm`, transform: `scale(${pxPorMm / PX_POR_MM})` }}>
          <div className="rd-livre__area" style={{ height: `${util}mm` }}>{secao.blocos.map(b => <Moldura key={b.id} bloco={b} />)}</div>
          {rodape && <div className="rd-livre__rodape" style={{ left: `${l}mm`, right: `${l}mm`, height: `${v}mm` }}><span>{esquerda}</span>{rodape.numero && <span>Página {indice + 1} de {total}</span>}</div>}
        </div>
        <div className="rd-livre__margens" style={{ inset: `${v / papel.altura * 100}% ${l / papel.largura * 100}%` }} />
      </div>
      {!secao.blocos.length && <p className="rd-livre__vazia">Arraste um bloco da paleta para o lugar que quiser.</p>}
      {emCamadas.map(b => <Escudo key={b.id} bloco={b} secao={secao.id} papel={papel} aviso={cortes.find(c => c.bloco === b.id)?.tipo} erro={erros.includes(b.id)} semTeste={semTeste.includes(b.id)} />)}
      <Selecao secao={secao} papel={papel} pxPorMm={pxPorMm} />
      <MarcasDoGesto secao={secao.id} papel={papel} />
    </div>
  );
});
