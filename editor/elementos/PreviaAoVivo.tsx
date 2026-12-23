import { useRef } from 'react';
import { ElementoIsolado } from '../blocos/ElementoIsolado';
import { Alternador } from '../comum/Alternador';
import { erroDeSintaxe, usarRascunho } from '../estado/rascunho';

const LARGURAS = [{ valor: 'inteira', rotulo: 'Página inteira' }, { valor: 'meia', rotulo: 'Meia página' }] as const;

export function PreviaAoVivo() {
  const html = usarRascunho(s => s.rascunho.html), css = usarRascunho(s => s.rascunho.css), exemplo = usarRascunho(s => s.rascunho.exemplo), fontes = usarRascunho(s => s.rascunho.fontes), meia = usarRascunho(s => s.meiaPagina);
  // Uma regra pela metade não pode apagar o estilo todo: até ela fechar, vale o último CSS inteiro.
  const inteiro = useRef('');
  if (!erroDeSintaxe(css)) inteiro.current = css;
  return (
    <section aria-label="Prévia" className="rd-cartao rd-previa-viva">
      <div className="rd-previa-viva__topo">
        <h2>Prévia</h2>
        <Alternador rotulo="Largura da prévia" valor={meia ? 'meia' : 'inteira'} opcoes={LARGURAS} aoMudar={v => usarRascunho.setState({ meiaPagina: v === 'meia' })} />
      </div>
      <div className="rd-previa-viva__fundo rd-pontilhado">
        <div className={meia ? 'rd-previa-viva__meia' : undefined}><ElementoIsolado html={html} css={inteiro.current} exemplo={exemplo} fontes={fontes} /></div>
      </div>
    </section>
  );
}
