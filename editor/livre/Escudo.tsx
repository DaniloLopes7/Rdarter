import { memo } from 'react';
import { rotuloDoBloco } from '../../nucleo/blocos';
import type { Bloco } from '../../nucleo/tipos';
import { usarBiblioteca } from '../estado/biblioteca';
import { selecionar, usarInterface } from '../estado/interface';
import { usarMedidas } from '../estado/medidas';
import { usarDocumento } from '../estado/documento';
import { companheiros, editarBloco } from './acoes';
import { caixaDe, lugar, type Papel } from './caixa';
import { apertarBloco, estaApertando } from './gestos';
import { abrirMenuNaFolha } from './menu';

const NOMES: Record<Bloco['tipo'], string> = { texto: 'Texto', codigo: 'Código R', tabela: 'Tabela', imagem: 'Imagem', elemento: 'Elemento', forma: 'Forma' };

interface Props { bloco: Bloco; secao: string; papel: Papel; aviso?: 'nao-cabe' | 'fora'; erro: boolean; semTeste: boolean }

/** Área que recebe o mouse e o foco no lugar do bloco. Fica sem escala, por cima da folha. */
export const Escudo = memo(function Escudo({ bloco, secao, papel, aviso, erro, semTeste }: Props) {
  const elementos = usarBiblioteca(s => s.elementos), altura = usarMedidas(s => s.alturas[bloco.id]);
  const ligado = usarInterface(s => s.selecao.includes(bloco.id)), editando = usarInterface(s => s.editando === bloco.id);
  const { top, height, ...resto } = lugar(caixaDe(bloco, altura === undefined ? {} : { [bloco.id]: altura }), papel);
  const doGrupo = () => companheiros(bloco, usarDocumento.getState().projeto?.secoes.find(s => s.id === secao)?.blocos ?? []);
  return (
    <button
      type="button" id={`bloco-${bloco.id}`} className="rd-escudo" aria-label={`${NOMES[bloco.tipo]}, ${rotuloDoBloco(bloco, [...elementos])}`} aria-pressed={ligado}
      // Linha fina: a área de clique tem pelo menos 10 px, centrada nela.
      style={{ ...resto, top: `calc(${top} - max(0px, 10px - ${height}) / 2)`, height: `max(10px, ${height})`, cursor: bloco.travado ? 'default' : 'move', visibility: editando ? 'hidden' : undefined }}
      onPointerDown={e => apertarBloco(e, bloco.id, secao)}
      onDoubleClick={e => { e.stopPropagation(); editarBloco(bloco); }}
      // Sem posição do mouse, o clique veio do Enter ou da barra de espaço.
      onClick={e => { e.stopPropagation(); if (e.detail === 0) editarBloco(bloco); }}
      onFocus={() => { if (!estaApertando() && !usarInterface.getState().selecao.includes(bloco.id)) selecionar(doGrupo(), secao); }}
      onContextMenu={e => {
        e.preventDefault(); e.stopPropagation();
        if (!usarInterface.getState().selecao.includes(bloco.id)) selecionar(doGrupo(), secao);
        abrirMenuNaFolha(e, bloco.id);
      }}
    >
      {(erro || aviso || semTeste) && (
        <span className="rd-escudo__selos">
          {erro && <span className="rd-selo rd-selo--erro">Erro</span>}
          {aviso && <span className="rd-selo rd-selo--aviso">{aviso === 'nao-cabe' ? 'Não cabe' : 'Fora da página'}</span>}
          {semTeste && <span className="rd-selo rd-selo--aviso">Falta testar</span>}
        </span>
      )}
    </button>
  );
});
