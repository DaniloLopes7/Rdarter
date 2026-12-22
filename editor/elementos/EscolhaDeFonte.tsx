import { FONTES_DO_APP, familiaCss } from '../../nucleo/fontes';
import { Cartao } from '../comum/Cartao';

const FONTES: readonly (readonly [string, string])[] = [
  ['', 'Fonte do documento'], ['Inter, sans-serif', 'Inter'], ["'Times New Roman', serif", 'Times New Roman'], ["'JetBrains Mono', monospace", 'JetBrains Mono'],
  ...FONTES_DO_APP.filter(f => !['Inter', 'Times New Roman', 'JetBrains Mono'].includes(f.nome)).map(f => [familiaCss(f.nome), f.nome] as const)];

export function EscolhaDeFonte({ valor, aoMudar }: { valor: string; aoMudar: (fonte: string) => void }) {
  return (
    <Cartao className="rd-letra">
      <span aria-hidden="true" className="rd-letra__amostra" style={{ fontFamily: valor || 'var(--font-documento)' }}>Aa</span>
      <label>
        <strong>Fonte</strong>
        <select value={valor} onChange={e => aoMudar(e.target.value)}>
          {FONTES.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
          {!FONTES.some(([v]) => v === valor) && <option value={valor}>{valor}</option>}
        </select>
      </label>
    </Cartao>
  );
}
