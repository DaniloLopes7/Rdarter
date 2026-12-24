import { Icone, type NomeDeIcone } from '../comum/Icone';
import { usarQuadro } from '../estado/quadro';

/** A peça que vem da lista, enquanto não chega à prévia. */
export function PecaNoMouse() {
  const t = usarQuadro(s => s.trazendo);
  return t && !t.dentro ? <div className="rd-peca-no-mouse" aria-hidden="true" style={{ left: t.x, top: t.y }}><Icone nome={t.peca.icone as NomeDeIcone} />{t.peca.nome}</div> : null;
}
