import { Suspense, lazy } from 'react';
import { lerFuncao } from '../../nucleo/item';
import { usarRascunho } from '../estado/rascunho';

const CaixaDeCodigo = lazy(() => import('./CaixaDeCodigo'));

export function CodigoDaFuncao() {
  const f = usarRascunho(s => lerFuncao(s.rascunho.r)), n = f?.ajustes.filter(a => a.tipo !== 'medida').length ?? 0;
  return (
    <section aria-label="Código do item" className="rd-cartao rd-codigo-do-elemento">
      <div className="rd-codigo-do-elemento__topo">
        <strong>Função em R</strong>
        <span role="status" className={f ? undefined : 'rd-codigo-do-elemento__problema'}>{f ? `${f.nome}: ${n} ${n === 1 ? 'ajuste' : 'ajustes'}` : 'Falta uma função: nome <- function() { … }'}</span>
      </div>
      <Suspense fallback={<div className="rd-caixa-de-codigo" />}><CaixaDeCodigo aba="r" /></Suspense>
    </section>
  );
}
