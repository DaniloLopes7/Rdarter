import { Suspense, lazy, useDeferredValue, useEffect } from 'react';
import { usarInterface, type Tela } from './estado/interface';
import { Aviso } from './janelas/Aviso';
import { MenuDoElemento } from './janelas/MenuDoElemento';
import { Pergunta } from './janelas/Pergunta';

/** Cada tela é um arquivo à parte, carregado na primeira vez em que aparece. */
const TELAS = {
  'primeiro-uso': lazy(() => import('./telas/PrimeiroUso')), projetos: lazy(() => import('./telas/Projetos')), elementos: lazy(() => import('./telas/Elementos')),
  configuracoes: lazy(() => import('./telas/Configuracoes')), 'criar-elemento': lazy(() => import('./telas/CriarElemento')), montar: lazy(() => import('./telas/Montar')), previa: lazy(() => import('./telas/Previa')),
} satisfies Record<Tela, unknown>;
const GerarPdf = lazy(() => import('./janelas/GerarPdf')), SeletorDeCor = lazy(() => import('./cor/SeletorDeCor')), ModelosDePagina = lazy(() => import('./janelas/ModelosDePagina')), TodosOsRecentes = lazy(() => import('./janelas/TodosOsRecentes'));

export function App() {
  // A tela anterior fica até a nova terminar de carregar, sem um quadro vazio no meio.
  const tela = useDeferredValue(usarInterface(s => s.tela)), pdf = usarInterface(s => s.pdf), seletor = usarInterface(s => s.seletor), pergunta = usarInterface(s => s.pergunta), modelos = usarInterface(s => s.modelos), recentes = usarInterface(s => s.recentes);
  const Conteudo = TELAS[tela];
  useEffect(() => { document.documentElement.dataset['tela'] = tela; }, [tela]);
  return (
    <div className="rd-app rd-fora">
      <div className="rd-janela">
        <Suspense fallback={null}><Conteudo /></Suspense>
        <Suspense fallback={null}>
          {seletor && <SeletorDeCor seletor={seletor} />}
          {modelos && <ModelosDePagina />}
          {recentes && <TodosOsRecentes />}
          {pdf && <GerarPdf pdf={pdf} />}
        </Suspense>
        <MenuDoElemento />
        {pergunta && <Pergunta key={pergunta.titulo} pergunta={pergunta} />}
        <Aviso />
      </div>
    </div>
  );
}
