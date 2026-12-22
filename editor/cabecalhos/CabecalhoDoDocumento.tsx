import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { Situacao } from '../comum/Situacao';
import { desfazer, gravarAgora, mudarDocumento, refazer, usarDocumento } from '../estado/documento';
import { mudarZoomDaPrevia, usarInterface } from '../estado/interface';
import { irPara } from '../estado/navegacao';

const TELAS = [{ valor: 'montar', rotulo: 'Montar' }, { valor: 'previa', rotulo: 'Prévia' }] as const;
const SITUACOES = { salvo: 'Salvo', salvando: 'Salvando…', falhou: 'Não salvo' };

/** Coluna do meio de Montar e Prévia. */
export function CabecalhoDoDocumento({ tela }: { tela: 'montar' | 'previa' }) {
  const titulo = usarDocumento(s => s.projeto?.titulo ?? ''), gravacao = usarDocumento(s => s.gravacao);
  const temPassado = usarDocumento(s => s.passado.length > 0), temFuturo = usarDocumento(s => s.futuro.length > 0);
  const porcentagem = usarInterface(s => s.porcentagemDaPrevia ?? Math.round(s.zoomDaPrevia * 100));
  return (
    <div className="rd-cabecalho">
      <div className="rd-cabecalho__nome">
        <input className="rd-nome" aria-label="Nome do projeto" title={titulo || undefined} value={titulo} onBlur={() => void gravarAgora()} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onChange={e => { const novo = e.target.value; mudarDocumento(p => ({ ...p, titulo: novo }), 'titulo'); }} />
        <Situacao className="rd-so-larga" andamento={gravacao !== 'salvo'}>{SITUACOES[gravacao]}</Situacao>
      </div>
      <Alternador<'montar' | 'previa'> rotulo="Modo" valor={tela} opcoes={TELAS} aoMudar={irPara} />
      {tela === 'montar'
        ? <div className="rd-cabecalho__grupo">
          <Botao quadrado icone="desfazer" aria-label="Desfazer" indisponivel={!temPassado} onClick={desfazer} />
          <Botao quadrado icone="refazer" aria-label="Refazer" indisponivel={!temFuturo} onClick={refazer} />
        </div>
        : <div className="rd-cabecalho__grupo">
          <Botao quadrado icone="menos" tamanhoDoIcone={18} aria-label="Diminuir zoom" onClick={() => mudarZoomDaPrevia(-1)} />
          <span className="rd-zoom">{porcentagem}%</span>
          <Botao quadrado icone="mais" tamanhoDoIcone={18} aria-label="Aumentar zoom" onClick={() => mudarZoomDaPrevia(1)} />
        </div>}
    </div>
  );
}
