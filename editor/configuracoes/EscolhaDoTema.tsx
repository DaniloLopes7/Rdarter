import type { TemaDoApp } from '../../nucleo/tipos';
import { Icone } from '../comum/Icone';
import { usarConfiguracoes } from '../estado/configuracoes';
import { mudarTema } from '../estado/tema';

const TEMAS: readonly { valor: TemaDoApp; nome: string }[] = [{ valor: 'claro', nome: 'Claro' }, { valor: 'escuro', nome: 'Escuro' }, { valor: 'sistema', nome: 'Igual ao sistema' }];

function Desenho({ tema }: { tema: 'claro' | 'escuro' }) {
  return <span className={`rd-desenho-do-tema rd-desenho-do-tema--${tema}`}><i /><i><b /></i><i /></span>;
}
/** Cada opção é uma janela em miniatura, com as cores que ela liga. */
export function EscolhaDoTema() {
  const atual = usarConfiguracoes(c => c.tema ?? 'sistema');
  return (
    <div className="rd-escolha-do-tema" role="radiogroup" aria-label="Tema">
      {TEMAS.map(({ valor, nome }) => (
        <label key={valor}>
          <input type="radio" name="tema-do-app" checked={valor === atual} onChange={() => mudarTema(valor)} />
          <span aria-hidden="true" className={valor === 'sistema' ? 'rd-desenho-duplo' : undefined}>{valor === 'sistema' ? <><Desenho tema="claro" /><Desenho tema="escuro" /></> : <Desenho tema={valor} />}</span>
          <span>{nome}{valor === atual && <Icone nome="certo" tamanho={16} />}</span>
        </label>
      ))}
    </div>
  );
}
