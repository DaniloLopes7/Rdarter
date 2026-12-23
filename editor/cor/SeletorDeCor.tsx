import { fecharSeletor, type SeletorAberto } from '../estado/interface';
import { JanelaDaCor } from './JanelaDaCor';
import { usarOrigem } from './origem';
import './seletor.css';

/** Mesma peça no editor e na criação de elemento. A moldura só o monta com `interface.seletor` preenchido. */
export default function SeletorDeCor({ seletor }: { seletor: SeletorAberto }) {
  const origem = usarOrigem(seletor);
  if (!origem) return null;
  return <>
    <div className="rd-fundo-de-menu" aria-hidden="true" onClick={fecharSeletor} />
    <JanelaDaCor key={`${seletor.onde}:${seletor.alvo}:${seletor.secao ?? seletor.ajuste ?? ''}`} seletor={seletor} origem={origem} />
  </>;
}
