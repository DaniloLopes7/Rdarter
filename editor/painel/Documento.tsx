import { todosOsBlocos } from '../../nucleo/blocos';
import { Icone } from '../comum/Icone';
import { NumerosDoDocumento } from '../comum/NumerosDoDocumento';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { usarDocumento } from '../estado/documento';
import { irPara } from '../estado/navegacao';
import { usarErros } from '../estado/problemas';
import { Estrutura } from './Estrutura';

const plural = (n: number, um: string, varios: string) => n === 1 ? um : varios;

export function Documento() {
  const projeto = usarDocumento(s => s.projeto), erros = usarErros().length;
  if (!projeto) return null;
  const paginas = projeto.secoes.length, blocos = todosOsBlocos(projeto).length;
  return <>
    <TituloDeSecao>Documento</TituloDeSecao>
    <NumerosDoDocumento itens={[{ numero: paginas, texto: plural(paginas, 'página', 'páginas') }, { numero: blocos, texto: plural(blocos, 'bloco', 'blocos') }, { numero: erros, texto: plural(erros, 'erro', 'erros'), ruim: erros > 0 }]} />
    <button type="button" className="rd-painel__pagina" onClick={() => irPara('previa')}><span>Página</span><span>{projeto.pagina.tamanho}, {projeto.pagina.orientacao}</span><Icone nome="avancar" tamanho={16} /></button>
    <Separador />
    <Estrutura projeto={projeto} />
  </>;
}
