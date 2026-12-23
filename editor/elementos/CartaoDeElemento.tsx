import { memo } from 'react';
import type { Elemento } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';
import { editarElemento, excluirDaBiblioteca, usarElemento } from '../estado/acoes';
import { abrirMenuDoElemento } from '../janelas/abrirMenuDoElemento';
import { MiniaturaDoElemento } from './MiniaturaDoElemento';
import { descreverElemento } from './grupos';

export const CartaoDeElemento = memo(function CartaoDeElemento({ elemento: e, emUso }: { elemento: Elemento; emUso: boolean }) {
  return (
    <article className="rd-cartao rd-cartao--clicavel rd-cartao-elemento" aria-label={e.rotulo} onContextMenu={ev => abrirMenuDoElemento(ev, e)}>
      <MiniaturaDoElemento elemento={e} />
      <div className="rd-cartao-elemento__pe">
        <div>
          <h2 className="rd-corta" title={e.rotulo}>{e.rotulo}</h2>
          <p className="rd-corta" title={descreverElemento(e, emUso)}>{descreverElemento(e, emUso)}</p>
        </div>
        {e.tipo !== 'bloco' && <BotaoDeIcone icone="editar" nome="Editar elemento" title="Editar" onClick={() => editarElemento(e.nome)} />}
        <BotaoDeIcone icone="excluir" nome="Excluir elemento" title="Excluir" onClick={() => excluirDaBiblioteca(e.nome)} />
        <Botao title="Inserir no documento aberto" onClick={() => usarElemento(e)}>Inserir</Botao>
      </div>
    </article>
  );
});
