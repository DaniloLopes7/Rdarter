import { useEffect, useMemo, useRef, useState } from 'react';
import { PAGINA_PADRAO } from '../../nucleo/blocos';
import { PAGINAS_PRONTAS } from '../../nucleo/paginas-prontas';
import type { ModeloDePagina, Projeto } from '../../nucleo/tipos';
import { Alternador } from '../comum/Alternador';
import { Botao } from '../comum/Botao';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { usarDocumento } from '../estado/documento';
import { desenhar, sortearSemente } from '../estado/folhas';
import { usarInterface } from '../estado/interface';
import { excluirModelo, fecharModelos, usarModelo, usarModelos } from '../estado/modelos-de-pagina';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import { usarFocoPreso } from './usarFocoPreso';
import './modelos.css';

const ONDE = [{ valor: 'comeco', rotulo: 'No começo' }, { valor: 'depois', rotulo: 'Depois da página em uso' }, { valor: 'fim', rotulo: 'No fim' }] as const;
type Lugar = (typeof ONDE)[number]['valor'];
const semResultados = {};

/** Documento de uma página só. As imagens do modelo estão dentro dele, e aqui viram endereços que a miniatura lê. */
function comoProjeto(m: ModeloDePagina): Projeto {
  const blocos = m.secao.blocos.map(b => b.tipo === 'imagem' && m.arquivos?.[b.arquivo] ? { ...b, arquivo: `data:image/${/\.svg$/i.test(b.arquivo) ? 'svg+xml' : b.arquivo.split('.').at(-1)};base64,${m.arquivos[b.arquivo]}` } : b);
  return { formato: 'rdarter/projeto', versao: 2, titulo: m.rotulo, pagina: { ...PAGINA_PADRAO, ...m.papel }, secoes: [{ ...m.secao, blocos }] };
}
function CartaoDoModelo({ modelo, doApp, ocupado, aoUsar }: { modelo: ModeloDePagina; doApp: boolean; ocupado: boolean; aoUsar: (m: ModeloDePagina) => void }) {
  const [pronto, setPronto] = useState(modelo), projeto = useMemo(() => comoProjeto(pronto), [pronto]);
  // As páginas do app não trazem o desenho: cada abertura da janela mostra um diferente.
  useEffect(() => {
    let vale = true;
    if (doApp) void Promise.all(modelo.secao.blocos.map(async b => b.tipo === 'folhas' && !b.desenho ? { ...b, desenho: await desenhar({ ...b, semente: sortearSemente() }) } : b))
      .then(blocos => { if (vale) setPronto({ ...modelo, secao: { ...modelo.secao, blocos } }); }, () => {});
    return () => { vale = false; };
  }, [modelo, doApp]);
  return (
    <div className="rd-pagina-modelo">
      <button type="button" aria-label={`Usar ${modelo.rotulo}`} aria-disabled={ocupado || undefined} onClick={() => { if (!ocupado) aoUsar(modelo); }}>
        <MiniaturaDoDocumento projeto={projeto} resultados={semResultados} pasta={null} largura={156} />
      </button>
      <span><span title={modelo.rotulo}>{modelo.rotulo}</span>{!doApp && <BotaoDeIcone icone="excluir" tamanhoDoIcone={16} nome={`Excluir ${modelo.rotulo}`} onClick={() => excluirModelo(modelo.nome)} />}</span>
    </div>
  );
}

export default function ModelosDePagina() {
  const caixa = useRef<HTMLDivElement>(null), [onde, setOnde] = useState<Lugar>('depois'), modelos = usarModelos(s => s.modelos), inserindo = usarModelos(s => s.inserindo);
  usarFocoPreso(caixa);
  const usar = (m: ModeloDePagina, doApp: boolean) => {
    const secoes = usarDocumento.getState().projeto?.secoes ?? [], { selecao, secaoEmUso } = usarInterface.getState();
    const atual = secoes.findIndex(s => s.id === secaoEmUso || s.blocos.some(b => b.id === selecao[0]));
    void usarModelo(m, onde === 'comeco' ? 0 : onde === 'fim' || atual < 0 ? secoes.length : atual + 1, doApp);
  };
  return (
    <div className="rd-veu">
      <div ref={caixa} tabIndex={-1} className="rd-escolha-de-modelo" role="dialog" aria-modal="true" aria-labelledby="modelos-titulo" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); fecharModelos(); } }}>
        <h2 id="modelos-titulo" className="titulo-resultado">Página de um modelo</h2>
        <Alternador<Lugar> rotulo="Onde a página entra" valor={onde} opcoes={ONDE} aoMudar={setOnde} />
        <h3>Do RDarter</h3>
        <div className="rd-escolha-de-modelo__grade">{PAGINAS_PRONTAS.map(m => <CartaoDoModelo key={m.nome} modelo={m} doApp ocupado={!!inserindo} aoUsar={x => usar(x, true)} />)}</div>
        <h3>Meus modelos</h3>
        {modelos.length ? <div className="rd-escolha-de-modelo__grade">{modelos.map(m => <CartaoDoModelo key={m.nome} modelo={m} doApp={false} ocupado={!!inserindo} aoUsar={x => usar(x, false)} />)}</div>
          : <p>Ainda não há nenhum. Na barra acima de uma página, clique em “Salvar página como modelo”.</p>}
        <div className="rd-escolha-de-modelo__acoes"><span role="status">{inserindo ? 'Montando a página…' : ''}</span><Botao grande onClick={fecharModelos}>Fechar</Botao></div>
      </div>
    </div>
  );
}
