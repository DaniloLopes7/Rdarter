import { memo, type CSSProperties } from 'react';
import { temRodape } from '../../nucleo/geometria';
import type { ModoDePagina } from '../../nucleo/tipos';
import { Alternador } from '../comum/Alternador';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { passarParaFluxo, passarParaLivre, podeJuntar, removerPagina } from '../estado/acoes';
import { mudarDocumento, usarDocumento } from '../estado/documento';
import { salvarPaginaComoModelo } from '../estado/modelos-de-pagina';
import { abrirSeletor, alternarGrade, mudarZoomDaFolha, usarInterface } from '../estado/interface';

const MODOS = [{ valor: 'fluxo', rotulo: 'Em fluxo' }, { valor: 'livre', rotulo: 'Livre' }] as const satisfies readonly { valor: ModoDePagina; rotulo: string }[];

export const margemDaBarra = (indice: number): CSSProperties => ({ maxWidth: 'var(--largura-folha)', margin: `${indice ? '34px' : '0'} auto 12px` });

/** Fica acima de cada folha e vale só para ela. */
export const BarraDaPagina = memo(function BarraDaPagina({ secao, indice, modo, rodape }: { secao: string; indice: number; modo: ModoDePagina; rodape: boolean }) {
  const grade = usarInterface(s => s.grade), junta = usarDocumento(s => !!s.projeto && podeJuntar(s.projeto, indice));
  // A primeira página em fluxo só sai se a seguinte for livre: entre duas em fluxo, o botão fica na segunda.
  const sai = usarDocumento(s => !!s.projeto && s.projeto.secoes.length > 1 && (indice > 0 || modo === 'livre' || s.projeto.secoes[1]?.modo === 'livre'));
  const fundo = usarDocumento(s => s.projeto?.secoes[indice]?.fundo ?? s.projeto?.pagina.fundo ?? 'var(--doc-branco)');
  const trocarRodape = () => mudarDocumento(p => ({
    ...p,
    // Com tudo desligado no documento, ligar aqui precisa mostrar alguma coisa: o número da página.
    pagina: rodape || temRodape(p.pagina, {}) ? p.pagina : { ...p.pagina, rodape: { ...p.pagina.rodape, numero: true } },
    secoes: p.secoes.map(s => s.id === secao ? { ...s, rodape: !rodape } : s),
  }));
  return (
    <div className="rd-barra-pagina" id={`pagina-${secao}`} style={margemDaBarra(indice)}>
      <h2>Página {indice + 1}</h2>
      <Alternador<ModoDePagina> pequeno rotulo="Modo da página" valor={modo} opcoes={MODOS} aoMudar={m => m === 'livre' ? passarParaLivre(secao) : passarParaFluxo(secao)} />
      <div className="rd-barra-pagina__acoes">
        <button type="button" className="rd-botao-icone" aria-label="Cor desta página" title="Cor desta página" onClick={e => abrirSeletor('fundo', 'pagina', e.currentTarget, 'baixo', false, secao)}><span className="rd-amostra" style={{ background: fundo }} /></button>
        <BotaoDeIcone icone="salvar" nome="Salvar página como modelo" onClick={() => salvarPaginaComoModelo(secao)} />
        {modo === 'livre' && <>
          <BotaoDeIcone icone="grade" nome="Mostrar a grade de 5 mm e encaixar nela" ligado={grade} onClick={alternarGrade} />
          <BotaoDeIcone icone="rodape" nome="Rodapé nesta página" ligado={rodape} onClick={trocarRodape} />
          <BotaoDeIcone icone="menos" nome="Diminuir a página" onClick={() => mudarZoomDaFolha(-1)} />
          <BotaoDeIcone icone="mais" nome="Aumentar a página" onClick={() => mudarZoomDaFolha(1)} />
        </>}
        {sai && <BotaoDeIcone icone={junta ? 'fechar' : 'excluir'} nome={junta ? 'Juntar com a página anterior' : 'Excluir página'} onClick={() => removerPagina(secao)} />}
      </div>
    </div>
  );
});
