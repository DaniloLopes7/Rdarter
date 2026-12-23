import { Icone } from '../comum/Icone';
import { importar } from '../estado/acoes';

/** O arquivo pode ser solto em qualquer ponto da janela: `iniciar.ts` recebe todos. Aqui fica o convite. */
export function AreaDeImportar() {
  return (
    <button type="button" className="rd-area-de-importar" onClick={() => void importar()}>
      <span><Icone nome="importar" tamanho={22} /></span>
      <strong>Importar assets</strong>
      <small>Solte aqui arquivos HTML, CSS, R, JSON ou imagens</small>
    </button>
  );
}
