import { ItemDaLista } from '../comum/ItemDaLista';
import { usarDocumento } from '../estado/documento';
import { usarInterface } from '../estado/interface';
import { irPara } from '../estado/navegacao';
import { usarErros } from '../estado/problemas';
import { BarraLateral } from './BarraLateral';

const DESTINOS = [['projetos', 'Projetos', 'projetos'], ['elementos', 'Elementos', 'elemento'], ['configuracoes', 'Configurações', 'configuracoes']] as const;

/** Área do app: Projetos, Elementos e Configurações, e o atalho para o documento aberto. */
export function BarraDoApp() {
  const tela = usarInterface(s => s.tela), titulo = usarDocumento(s => s.projeto?.titulo), paginas = usarDocumento(s => s.projeto?.secoes.length ?? 0), erros = usarErros().length;
  return (
    <BarraLateral>
      <nav aria-label="Principal" className="rd-navegacao">
        {DESTINOS.map(([destino, nome, icone]) => <ItemDaLista key={destino} tipo="navegacao" icone={icone} texto={nome} atual={tela === destino} onClick={() => irPara(destino)} />)}
      </nav>
      {titulo !== undefined && <>
        <h2 className="rd-titulo-lateral">Documento aberto</h2>
        <button type="button" className="rd-documento-aberto" onClick={() => irPara('montar')}>
          <strong className="rd-corta" title={titulo}>{titulo || 'Sem título'}</strong>
          <small>{paginas} {paginas === 1 ? 'página' : 'páginas'}{erros > 0 && `, ${erros} ${erros === 1 ? 'erro' : 'erros'}`}</small>
        </button>
      </>}
    </BarraLateral>
  );
}
