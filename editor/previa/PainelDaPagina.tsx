import { useId } from 'react';
import { dimensoes } from '../../nucleo/geometria';
import { trocarPapel } from '../../nucleo/secoes';
import type { Pagina, TamanhoDePapel } from '../../nucleo/tipos';
import { Campo } from '../comum/Campo';
import { CampoNumerico } from '../comum/CampoNumerico';
import { Cartao } from '../comum/Cartao';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { LadrilhoDeTema } from '../comum/LadrilhoDeTema';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { desfazer, mudarDocumento, usarDocumento } from '../estado/documento';
import { abrirSeletor, avisar } from '../estado/interface';
// Quem abre a Prévia direto de Projetos ainda não passou por Montar, que carrega este estilo.
import '../painel/painel.css';

const PAPEIS: readonly TamanhoDePapel[] = ['A4', 'A5', 'A3', 'Carta', 'Ofício'];
const RODAPE = [['numero', 'Número', 'numero-da-pagina'], ['titulo', 'Título', 'titulo'], ['data', 'Data', 'data']] as const;

/** Papel e orientação. As molduras das páginas livres acompanham, na mesma proporção. */
export function mudarPapel(mudanca: Partial<Pick<Pagina, 'tamanho' | 'orientacao'>>) {
  const { projeto } = usarDocumento.getState();
  if (!projeto || (Object.keys(mudanca) as (keyof typeof mudanca)[]).every(k => projeto.pagina[k] === mudanca[k])) return;
  mudarDocumento(p => trocarPapel(p, { ...p.pagina, ...mudanca }));
  const depois = usarDocumento.getState().projeto;
  // Só desfaz esta troca: depois de outra mudança, o botão não mexe em mais nada.
  if (projeto.secoes.some(s => s.modo === 'livre' && s.blocos.length)) avisar('As páginas livres foram ajustadas ao novo tamanho', 'Desfazer', () => { if (usarDocumento.getState().projeto === depois) desfazer(); });
}
const mudarPagina = (mudanca: Partial<Pagina>, etiqueta?: string) => mudarDocumento(p => ({ ...p, pagina: { ...p.pagina, ...mudanca } }), etiqueta);

export function PainelDaPagina({ pagina }: { pagina: Pagina }) {
  const id = useId(), { largura, altura } = dimensoes(pagina);
  const topo = pagina.cabecalho, porTopo = (m: Partial<NonNullable<Pagina['cabecalho']>>, etiqueta?: string) => {
    const novo = { texto: '', numero: false, ...topo, ...m };
    mudarPagina({ cabecalho: novo.texto || novo.numero ? novo : undefined }, etiqueta);
  };
  return <>
    <TituloDeSecao>Tamanho da página</TituloDeSecao>
    <div className="rd-temas">
      {PAPEIS.map(t => <LadrilhoDeTema key={t} nome={t} ligado={t === pagina.tamanho} style={t.length > 2 ? { fontSize: 15 } : undefined} aoClicar={() => mudarPapel({ tamanho: t })}>{t}</LadrilhoDeTema>)}
    </div>
    <Separador />
    <TituloDeSecao>Orientação e margens</TituloDeSecao>
    <Ferramentas>
      <Cartao className="rd-medida-da-folha">
        <span>{largura} × {altura}</span>
        <label htmlFor={id}><strong>Orientação</strong>
          <select id={id} value={pagina.orientacao} onChange={e => mudarPapel({ orientacao: e.target.value === 'paisagem' ? 'paisagem' : 'retrato' })}>
            <option value="retrato">Retrato</option><option value="paisagem">Paisagem</option>
          </select>
        </label>
      </Cartao>
      <Deslizante esticado nome="Vertical" rotulo="Margem vertical" icone="margem-vertical" minimo={5} maximo={50} valor={pagina.margemVertical} texto={`${pagina.margemVertical} mm`} style={{ gridColumn: 4, gridRow: '1 / 4' }} aoMudar={margemVertical => mudarPagina({ margemVertical }, 'pagina:vertical')} />
      <Deslizante esticado nome="Lateral" rotulo="Margem lateral" icone="margem-lateral" minimo={5} maximo={50} valor={pagina.margemLateral} texto={`${pagina.margemLateral} mm`} style={{ gridColumn: 5, gridRow: '1 / 4' }} aoMudar={margemLateral => mudarPagina({ margemLateral }, 'pagina:lateral')} />
    </Ferramentas>
    <Separador />
    <TituloDeSecao>Rodapé</TituloDeSecao>
    <Ferramentas>
      {RODAPE.map(([chave, nome, icone]) => <Ferramenta key={chave} nome={nome} icone={icone} ligada={pagina.rodape[chave]} aoClicar={() => mudarPagina({ rodape: { ...pagina.rodape, [chave]: !pagina.rodape[chave] } })} />)}
    </Ferramentas>
    <Separador />
    <TituloDeSecao>Cabeçalho</TituloDeSecao>
    <div className="rd-painel__campos">
      <Campo nome="Texto" valor={topo?.texto ?? ''} placeholder="Aparece no alto das páginas em fluxo" data-desfazer-do-app="" aoMudar={texto => porTopo({ texto }, 'pagina:cabecalho')} />
    </div>
    <Ferramentas className="rd-painel__campos--depois">
      <Ferramenta nome="Número" rotulo="Número da página no cabeçalho" icone="numero-da-pagina" ligada={!!topo?.numero} aoClicar={() => porTopo({ numero: !topo?.numero })} />
      <div className="rd-primeira-pagina"><CampoNumerico letra="1ª" nome="Número da primeira página" unidade="" inteiro minimo={1} maximo={9999} valor={pagina.primeiraPagina ?? 1} aoMudar={n => mudarPagina({ primeiraPagina: n > 1 ? n : undefined }, 'pagina:primeira')} /><span>Número da primeira página</span></div>
    </Ferramentas>
    <Separador />
    <TituloDeSecao>Cor das folhas</TituloDeSecao>
    <Ferramentas>
      <Ferramenta nome="Fundo" rotulo="Escolher a cor de todas as folhas" cor={pagina.fundo ?? 'var(--doc-branco)'} aoClicar={e => abrirSeletor('fundo', 'pagina', e.currentTarget, 'cima')} />
    </Ferramentas>
    <p className="rd-exportar__texto">Vale para o documento todo. Para uma página só, use o botão de cor na barra dela, em Montar.</p>
  </>;
}
