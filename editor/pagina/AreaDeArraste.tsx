import { useEffect, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, MeasuringStrategy, MouseSensor, TouchSensor, pointerWithin, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragMoveEvent } from '@dnd-kit/core';
import { acharBloco } from '../../nucleo/blocos';
import { dimensoes, tamanhoInicial, arredondar } from '../../nucleo/livre';
import { inserirBloco, moverBloco, removerBlocos } from '../../nucleo/secoes';
import { registrarAtalhos } from '../atalhos';
import { Icone } from '../comum/Icone';
import type { Destino } from '../estado/acoes';
import { mudarDocumento, usarDocumento } from '../estado/documento';
import { fecharMenu, selecionar, usarInterface, type LugarDeSoltar } from '../estado/interface';
import type { Arraste, LugarDoArraste } from './arraste';

/**
 * O bloco ganha da folha em volta dele. No vão entre dois blocos, vale o mais próximo:
 * só abaixo do último é que o bloco vai para o fim da página.
 */
const colisao: CollisionDetection = args => {
  const dados = (id: unknown) => args.droppableContainers.find(d => d.id === id)?.data.current as LugarDoArraste | undefined;
  const achados = pointerWithin(args), bloco = achados.find(a => dados(a.id)?.tipo === 'bloco');
  if (bloco) return [bloco];
  const folha = achados[0], lugar = folha && dados(folha.id), p = args.pointerCoordinates;
  if (!folha) return [];
  if (lugar?.tipo !== 'pagina' || !p) return achados.slice(0, 1);
  let perto: { id: typeof folha.id; distancia: number } | null = null, fim = -Infinity;
  for (const { id, data } of args.droppableContainers) {
    const d = data.current as LugarDoArraste | undefined, r = args.droppableRects.get(id);
    if (d?.tipo !== 'bloco' || d.secao !== lugar.secao || !r) continue;
    fim = Math.max(fim, r.bottom);
    const distancia = Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom));
    if (!perto || distancia < perto.distancia) perto = { id, distancia };
  }
  return perto && p.y <= fim ? [{ id: perto.id }] : [folha];
};
/** Lê a posição real do ponteiro: a página pode ter rolado durante o arraste. */
let ponteiro = { x: 0, y: 0 };
const seguir = (e: PointerEvent) => { ponteiro = { x: e.clientX, y: e.clientY }; };

/** Depois do Esc, o botão ainda está apertado. Ao soltar, o navegador manda um clique para a folha, que tiraria a seleção. */
function ignorarOClique() {
  const engolir = (e: MouseEvent) => { e.stopPropagation(); e.preventDefault(); };
  window.addEventListener('click', engolir, true);
  // O clique vem logo depois de soltar o botão, antes de qualquer temporizador. No toque interrompido
  // não há `pointerup`: o toque seguinte também encerra a espera.
  const parar = () => {
    for (const nome of ['pointerup', 'pointerdown'] as const) window.removeEventListener(nome, parar, true);
    setTimeout(() => window.removeEventListener('click', engolir, true));
  };
  for (const nome of ['pointerup', 'pointerdown'] as const) window.addEventListener(nome, parar, true);
}

function destinoDe(e: DragMoveEvent | DragEndEvent): Destino | null {
  const lugar = e.over?.data.current as LugarDoArraste | undefined, caixa = e.over?.rect;
  if (!lugar || !caixa) return null;
  if (lugar.tipo === 'pagina') return { secao: lugar.secao, indice: lugar.blocos };
  if (lugar.tipo === 'bloco') {
    const passou = lugar.meia ? ponteiro.x > caixa.left + caixa.width / 2 : ponteiro.y > caixa.top + caixa.height / 2;
    return { secao: lugar.secao, indice: lugar.indice + Number(passou) };
  }
  const { projeto } = usarDocumento.getState();
  if (!projeto) return null;
  const folha = dimensoes(projeto.pagina);
  return { secao: lugar.secao, x: (ponteiro.x - caixa.left) / caixa.width * folha.largura, y: (ponteiro.y - caixa.top) / caixa.height * folha.altura };
}

/** Leva um bloco que já existe. Entre páginas de modos diferentes, o núcleo põe ou tira a moldura. */
function levarBloco(id: string, destino: Destino) {
  mudarDocumento(p => {
    const alvo = acharBloco(p, id);
    if (!alvo) return p;
    if ('indice' in destino) {
      const indice = destino.indice - Number(alvo.secao.id === destino.secao && alvo.indice < destino.indice);
      return alvo.secao.id === destino.secao && alvo.indice === indice ? p : moverBloco(p, id, { secao: destino.secao, indice });
    }
    const secao = p.secoes.find(s => s.id === destino.secao);
    if (!secao) return p;
    const inicial = alvo.bloco.moldura ?? tamanhoInicial(alvo.bloco), folha = dimensoes(p.pagina);
    const prender = (centro: number, tamanho: number, total: number) => arredondar(Math.max(0, Math.min(total - tamanho, centro - tamanho / 2)));
    const moldura = { ...inicial, x: prender(destino.x, inicial.largura, folha.largura), y: prender(destino.y, inicial.altura, folha.altura) };
    const camada = Math.max(0, ...secao.blocos.map(b => b.camada ?? 0)) + 1;
    return inserirBloco(removerBlocos(p, [id]), { ...alvo.bloco, moldura, camada }, { secao: secao.id, indice: secao.blocos.length });
  });
  selecionar([id], destino.secao);
}

/** Arrastar da barra lateral para a página e entre blocos. Fica em volta da tela Montar inteira. */
export function AreaDeArraste({ children }: { children: ReactNode }) {
  const [arraste, setArraste] = useState<Arraste | null>(null);
  const sensores = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 4 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }));
  // Esc só cancela o arraste: o bloco continua selecionado.
  useEffect(() => arraste ? registrarAtalhos(e => e.key === 'Escape') : undefined, [arraste]);
  const marcar = (lugar: LugarDeSoltar | null) => {
    const agora = usarInterface.getState().lugar;
    if (agora?.secao !== lugar?.secao || agora?.indice !== lugar?.indice) usarInterface.setState({ lugar });
  };
  // Os dois eventos: no movimento em que o alvo muda, `onDragMove` ainda traz o alvo anterior.
  const mostrar = (e: DragMoveEvent) => { const d = destinoDe(e); marcar(d && 'indice' in d ? d : null); };
  const encerrar = () => { window.removeEventListener('pointermove', seguir, true); setArraste(null); marcar(null); };
  return (
    <DndContext
      sensors={sensores} collisionDetection={colisao} measuring={{ droppable: { strategy: MeasuringStrategy.WhileDragging } }}
      onDragStart={e => { window.addEventListener('pointermove', seguir, true); fecharMenu(); setArraste(e.active.data.current as Arraste); }}
      onDragMove={mostrar} onDragOver={mostrar}
      onDragEnd={e => {
        const destino = destinoDe(e), dados = e.active.data.current as Arraste | undefined;
        encerrar();
        if (!destino || !dados) return;
        if (dados.tipo === 'novo') dados.soltar(destino);
        else levarBloco(dados.id, destino);
      }}
      onDragCancel={() => { encerrar(); ignorarOClique(); }}
    >
      {children}
      <DragOverlay dropAnimation={null}>{arraste && <span className="rd-fantasma"><Icone nome={arraste.icone} tamanho={18} />{arraste.nome}</span>}</DragOverlay>
    </DndContext>
  );
}
