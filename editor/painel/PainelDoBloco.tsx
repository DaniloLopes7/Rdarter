import { soLivre, todosOsBlocos } from '../../nucleo/blocos';
import type { Bloco, Projeto } from '../../nucleo/tipos';
import { AtualizarElemento } from '../blocos/AtualizarElemento';
import { Separador } from '../comum/Separador';
import { acharElemento, usarBiblioteca } from '../estado/biblioteca';
import { usarDocumento } from '../estado/documento';
import { NOMES_DAS_FORMAS, NOMES_DOS_BLOCOS, iconeDoBloco } from '../pagina/icone-do-bloco';
import { CaixaDoBloco } from './CaixaDoBloco';
import { CamposDoBloco } from './CamposDoBloco';
import { CodigoDoBloco } from './CodigoDoBloco';
import { EstiloDoBloco } from './EstiloDoBloco';
import { Forma } from './Forma';
import { ImagemDoBloco } from './ImagemDoBloco';
import { PosicaoETamanho } from './PosicaoETamanho';
import { PropriedadesDasFolhas } from './PropriedadesDasFolhas';
import { PropriedadesDoCodigo } from './PropriedadesDoCodigo';
import { PropriedadesDoTexto } from './PropriedadesDoTexto';
import { TopoDoPainel } from './TopoDoPainel';
import { TrechoDoTexto } from './TrechoDoTexto';

/** "Bloco 8 de 15" ou, na página livre, a página e a vez do código. */
function lugarDoBloco(p: Projeto, b: Bloco): string {
  const todos = todosOsBlocos(p), pagina = p.secoes.findIndex(s => s.blocos.some(q => q.id === b.id));
  if (p.secoes[pagina]?.modo !== 'livre') return `Bloco ${todos.findIndex(q => q.id === b.id) + 1} de ${todos.length}`;
  return `Página ${pagina + 1}, livre${b.tipo === 'codigo' ? `. Roda em ${todos.filter(q => q.tipo === 'codigo').findIndex(q => q.id === b.id) + 1}º lugar` : ''}`;
}

export function PainelDoBloco({ bloco: b }: { bloco: Bloco }) {
  const lugar = usarDocumento(s => s.projeto ? lugarDoBloco(s.projeto, b) : ''), secao = usarDocumento(s => s.projeto?.secoes.find(q => q.blocos.some(x => x.id === b.id))?.id ?? '');
  usarBiblioteca(s => s.elementos);
  const livre = !!b.moldura, titulo = b.tipo === 'elemento' ? acharElemento(b.modelo)?.rotulo ?? 'Elemento' : b.tipo === 'forma' ? NOMES_DAS_FORMAS[b.forma] : NOMES_DOS_BLOCOS[b.tipo];
  return <>
    <TopoDoPainel icone={iconeDoBloco(b)} titulo={titulo} lugar={lugar} />
    {livre && <PosicaoETamanho secao={secao} blocos={[b]} />}
    {b.tipo === 'forma' && <Forma bloco={b} />}
    {b.tipo === 'folhas' && <PropriedadesDasFolhas bloco={b} />}
    {b.tipo === 'elemento' && <><CamposDoBloco bloco={b} /><AtualizarElemento bloco={b} /><Separador /></>}
    {b.tipo === 'imagem' && <><ImagemDoBloco bloco={b} /><Separador /></>}
    {b.tipo === 'codigo' && <>
      {livre && <CodigoDoBloco bloco={b} />}
      <EstiloDoBloco bloco={b} /><Separador /><PropriedadesDoCodigo bloco={b} /><Separador />
    </>}
    {(b.tipo === 'texto' || b.tipo === 'tabela') && <><EstiloDoBloco bloco={b} /><Separador /><PropriedadesDoTexto bloco={b} /><Separador /></>}
    {!soLivre(b.tipo) && <CaixaDoBloco bloco={b} />}
    {b.tipo === 'texto' && <TrechoDoTexto id={b.id} />}
  </>;
}
