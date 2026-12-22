import { useId, useState } from 'react';
import { dimensoes } from '../../nucleo/geometria';
import { trocarPapel } from '../../nucleo/secoes';
import type { Pagina, TamanhoDePapel } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { Cartao } from '../comum/Cartao';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { LadrilhoDeTema } from '../comum/LadrilhoDeTema';
import { Separador } from '../comum/Separador';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { desfazer, gravarAgora, mudarDocumento, usarDocumento } from '../estado/documento';
import { avisar } from '../estado/interface';
import { pedir, ponte } from '../ponte';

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
  const id = useId(), { largura, altura } = dimensoes(pagina), [exportando, setExportando] = useState(false);
  async function exportar() {
    if (exportando) return;
    setExportando(true);
    try {
      if (!await gravarAgora()) return;
      const { pasta, projeto } = usarDocumento.getState();
      if (!pasta || !projeto) return;
      const r = await pedir(ponte().projeto.exportarQmd(pasta, projeto));
      if (!r.ok) { if (r.codigo !== 'cancelado') avisar(r.mensagem, 'Fechar'); return; }
      const arquivo = r.valor?.arquivo;
      if (arquivo) avisar(`“${arquivo.split(/[\\/]/).at(-1)}” exportado`, 'Mostrar na pasta', () => void pedir(ponte().pdf.mostrarNaPasta(arquivo)).then(m => { if (!m.ok) avisar(m.mensagem, 'Fechar'); }));
    } finally { setExportando(false); }
  }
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
    <TituloDeSecao>Exportar</TituloDeSecao>
    <Botao indisponivel={exportando} onClick={() => void exportar()}>{exportando ? 'Exportando…' : 'Exportar .qmd'}</Botao>
    <p className="rd-exportar__texto">Para continuar no RStudio ou no Quarto. Vai com as imagens e o estilo.</p>
  </>;
}
