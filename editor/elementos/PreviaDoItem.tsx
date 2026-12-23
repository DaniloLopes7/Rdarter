import { useEffect } from 'react';
import { ProblemasDoR } from '../blocos/ProblemasDoR';
import { ResultadoDoItem } from '../blocos/ResultadoDoItem';
import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { usarConfiguracoes } from '../estado/configuracoes';
import { experimentar, itemDoRascunho, largarExperimento, usarExperimento } from '../estado/experimento';
import { usarRascunho } from '../estado/rascunho';

const LARGURAS = [{ valor: 'inteira', rotulo: 'Página inteira' }, { valor: 'meia', rotulo: 'Meia página' }] as const;
const ESPERA = 600;

/** O item como ele sai na página, com uma sessão do R só para esta tela. */
export function PreviaDoItem() {
  const r = usarRascunho(s => s.rascunho.r), valores = usarRascunho(s => s.rascunho.valores), rotulo = usarRascunho(s => s.rascunho.rotulo), meia = usarRascunho(s => s.meiaPagina), conferir = usarRascunho(s => s.conferir);
  const { resultado, rodando, mensagem } = usarExperimento(), sozinho = usarConfiguracoes(c => c.execucao.testarEnquantoEscrevo);
  useEffect(() => {
    if (conferir || !sozinho) return;
    const relogio = setTimeout(() => void experimentar(), usarExperimento.getState().resultado ? ESPERA : 0);
    return () => clearTimeout(relogio);
  }, [r, valores, meia, conferir, sozinho]);
  useEffect(() => largarExperimento, []);
  const tem = !!resultado && resultado.graficos.length + (resultado.partes?.length ?? 0) > 0;
  return (
    <section aria-label="Prévia" className="rd-cartao rd-previa-viva">
      <div className="rd-previa-viva__topo">
        <h2>Prévia</h2>
        <p className="rd-nota" role="status">{rodando ? 'Desenhando…' : ''}</p>
        {!sozinho && !conferir && <Botao icone="testar" style={{ marginRight: 8 }} onClick={() => void experimentar()}>Testar</Botao>}
        <Alternador rotulo="Largura da prévia" valor={meia ? 'meia' : 'inteira'} opcoes={LARGURAS} aoMudar={v => usarRascunho.setState({ meiaPagina: v === 'meia' })} />
      </div>
      <div className="rd-previa-viva__fundo rd-pontilhado">
        {conferir
          ? <div className="rd-previa-viva__conferir">Este item veio de um arquivo. O código roda com as suas permissões neste computador: leia antes de rodar.<Botao grande variante="principal" onClick={() => usarRascunho.setState({ conferir: false, sujo: true })}>Confiar e rodar</Botao></div>
          : <div className={meia ? 'rd-previa-viva__meia' : undefined}>
            {tem && <ResultadoDoItem rotulo={rotulo || 'Item'} resultado={resultado} />}
            {resultado && !tem && resultado.status === 'ok' && <p className="rd-previa-viva__conferir">A função não desenhou nem devolveu nada.</p>}
          </div>}
      </div>
      {(mensagem || (resultado && resultado.erros.length + resultado.avisos.length > 0)) && (
        <div className="rd-previa-viva__problemas">
          {mensagem ? <p role="alert" className="rd-faixa rd-faixa--aviso">{mensagem}</p> : <ProblemasDoR bloco={itemDoRascunho()} resultado={resultado!} />}
        </div>
      )}
    </section>
  );
}
