import { memo, useState } from 'react';
import { GRUPOS_DE_MODELOS } from '../../nucleo/modelos';
import { Botao } from '../comum/Botao';
import { criarProjeto } from '../estado/navegacao';
import { modelosProntos } from './modelos-prontos';

export const Modelos = memo(function Modelos() {
  const [grupo, escolher] = useState<(typeof GRUPOS_DE_MODELOS)[number]>('Básicos');
  const lista = modelosProntos.filter((m) => m.grupo === grupo);
  return (
    <section aria-labelledby="novo-documento">
      <h2 id="novo-documento" className="rd-titulo-secao">
        Novo documento
      </h2>
      <div className="rd-grupos-modelos" role="group" aria-label="Grupos de modelos">
        {GRUPOS_DE_MODELOS.map((g) => (
          <Botao
            key={g}
            aria-pressed={g === grupo}
            variante={g === grupo ? 'principal' : undefined}
            onClick={() => escolher(g)}
          >
            {g}
          </Botao>
        ))}
      </div>
      <div className="rd-modelos">
        {lista.map((m) => (
          <button
            key={m.chave}
            type="button"
            className="rd-cartao rd-cartao--clicavel rd-modelo"
            onClick={() => void criarProjeto(m.criar())}
          >
            <span className="rd-modelo__folha" aria-hidden="true">
              {m.capa ? <img src={m.capa} alt="" decoding="async" /> : <span className="rd-modelo__vazia" />}
            </span>
            <span className="rd-modelo__texto">
              <strong>{m.nome}</strong>
              <span>{m.descricao}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
});
