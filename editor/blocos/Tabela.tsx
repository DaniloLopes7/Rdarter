import type { BlocoTabela } from '../../nucleo/tipos';
import { TabelaEmEdicao } from './TabelaEmEdicao';
import { guardarEntrada } from './entrada';
import { gradeDaTabela, totalDeColunas } from './tabela';

export function Tabela({ bloco, ativo }: { bloco: BlocoTabela; ativo: boolean }) {
  if (ativo) return <TabelaEmEdicao bloco={bloco} />;
  const grade = gradeDaTabela(totalDeColunas(bloco.linhas));
  return (
    <div role="table" className="rd-tabela" onClick={e => guardarEntrada(bloco.id, e)}>
      {bloco.linhas.map((linha, i) => (
        <div key={i} role="row" className="rd-tabela__linha" style={grade}>
          {linha.map((texto, j) => <div key={j} role={i ? 'cell' : 'columnheader'} className="rd-tabela__celula" style={{ textAlign: bloco.alinhamentos?.[j] }}>{texto}</div>)}
        </div>
      ))}
    </div>
  );
}
