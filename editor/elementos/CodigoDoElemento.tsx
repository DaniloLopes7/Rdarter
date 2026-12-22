import { Suspense, lazy } from 'react';
import { camposDoHtml, problemaDoCss } from '../../nucleo/elemento';
import { Alternador } from '../comum/Alternador';
import { usarRascunho } from '../estado/rascunho';

const CaixaDeCodigo = lazy(() => import('./CaixaDeCodigo'));
const ABAS = [{ valor: 'html', rotulo: 'HTML' }, { valor: 'css', rotulo: 'CSS' }] as const;

export function CodigoDoElemento() {
  const aba = usarRascunho(s => s.aba), problema = usarRascunho(s => problemaDoCss(s.rascunho.css)), campos = usarRascunho(s => camposDoHtml(s.rascunho.html).length);
  return (
    <section aria-label="Código do elemento" className="rd-cartao rd-codigo-do-elemento">
      <div className="rd-codigo-do-elemento__topo">
        <Alternador rotulo="Arquivo" valor={aba} opcoes={ABAS} aoMudar={v => usarRascunho.setState({ aba: v })} />
        <span role="status" className={problema ? 'rd-codigo-do-elemento__problema' : undefined}>{problema ?? `${campos} ${campos === 1 ? 'campo' : 'campos'}`}</span>
      </div>
      <Suspense fallback={<div className="rd-caixa-de-codigo" />}><CaixaDeCodigo key={aba} aba={aba} /></Suspense>
    </section>
  );
}
