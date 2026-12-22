// Entrada só dos testes. Faz o mesmo que editor/principal.tsx, com esperas curtas, e deixa a ponte à vista do Playwright.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../editor/fontes.css';
import '../../../editor/tema.css';
import '../../../editor/componentes.css';
import { App } from '../../../editor/App';
import { criarPonteDeMemoria, type PonteDeMemoria } from '../../../editor/dev/ponte-de-memoria';
import { abrirTelaPedida } from '../../../editor/dev/telas';
import { usarBiblioteca } from '../../../editor/estado/biblioteca';
import { usarDocumento } from '../../../editor/estado/documento';
import { usarInterface } from '../../../editor/estado/interface';
import { usarMedidas } from '../../../editor/estado/medidas';
import { receberAberto } from '../../../editor/estado/navegacao';
import { usarRascunho } from '../../../editor/estado/rascunho';
import { usarResultados } from '../../../editor/estado/resultados';
import { iniciar } from '../../../editor/iniciar';
import { usarPonte } from '../../../editor/ponte';
import type { Projeto } from '../../../nucleo/tipos';

export interface JanelaDeTeste {
  ponte: PonteDeMemoria;
  estado: typeof estado;
  /** Grava o projeto no "disco" da ponte e abre em Montar, como quem clica nele na lista. */
  abrirProjeto(p: Projeto): Promise<void>;
}
declare global { interface Window { teste: JanelaDeTeste } }

const estado = { documento: usarDocumento, interface: usarInterface, resultados: usarResultados, rascunho: usarRascunho, biblioteca: usarBiblioteca, medidas: usarMedidas };

async function comecar() {
  const q = new URLSearchParams(location.search), tela = q.get('tela');
  const ponte = criarPonteDeMemoria({ demora: Number(q.get('demora') ?? 5), etapaDoPdf: Number(q.get('etapa') ?? 60) });
  usarPonte(ponte);
  if (q.has('sem-r')) ponte.fingir.semR(true);
  if (q.has('sem-pacotes')) ponte.fingir.semPacotes(true);
  window.teste = {
    ponte, estado,
    async abrirProjeto(p) { const r = await ponte.projeto.criar(p); if (r.ok) receberAberto(r.valor, 'montar'); },
  };
  await iniciar();
  // Sem `tela`, vale o que o app decide ao abrir.
  if (tela) await abrirTelaPedida(tela);
  createRoot(document.getElementById('raiz')!).render(createElement(App));
}
void comecar();
