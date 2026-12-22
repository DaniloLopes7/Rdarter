import { PECAS, acrescentarPeca } from '../../nucleo/elemento';
import type { NomeDeIcone } from '../comum/Icone';
import { ItemDaLista } from '../comum/ItemDaLista';
import { avisar } from '../estado/interface';
import { erroDeSintaxe, mudarRascunho, usarRascunho } from '../estado/rascunho';

const ICONES: readonly NomeDeIcone[] = ['titulo', 'paragrafo', 'numero-da-pagina', 'etiqueta', 'meia-pagina', 'lista', 'divisoria'];

function inserirPeca(indice: number) {
  // Sem conseguir ler o CSS, o núcleo não tem como saber se a regra da peça já existe.
  const problema = erroDeSintaxe(usarRascunho.getState().rascunho.css);
  if (problema) return avisar(`Corrija o código antes de inserir. ${problema}`, 'Ver o CSS', () => usarRascunho.setState({ aba: 'css' }));
  mudarRascunho(r => acrescentarPeca(r.html, r.css, indice));
}

export function PecasProntas() {
  return <>
    <h2 className="rd-titulo-lateral rd-titulo-lateral--pecas">Inserir no elemento</h2>
    {PECAS.map((p, i) => <ItemDaLista key={p.nome} tipo="elemento" icone={ICONES[i] ?? 'elemento'} texto={p.nome} onClick={() => inserirPeca(i)} />)}
    <div className="rd-dica-lateral"><strong>Campos</strong>Escreva <code>{'{{nome}}'}</code> no HTML para criar um campo que muda a cada uso.</div>
  </>;
}
