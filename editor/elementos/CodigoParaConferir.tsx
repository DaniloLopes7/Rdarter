import { CodigoR } from '../comum/CodigoR';
import './elementos.css';

/** Dentro da pergunta que vem antes de rodar um item importado pela primeira vez. */
export function CodigoParaConferir({ r }: { r: string }) {
  return <>
    O código roda com as suas permissões neste computador. Leia antes de confiar.
    <span className="rd-conferir" style={{ display: 'block' }} tabIndex={0} role="region" aria-label="Código do item"><CodigoR codigo={r} tamanho={12} /></span>
  </>;
}
