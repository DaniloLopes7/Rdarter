import { memo, useState } from 'react';
import { Botao } from '../comum/Botao';
import { criarProjeto } from '../estado/navegacao';
import { MiniaturaDoDocumento } from '../folhas/MiniaturaDoDocumento';
import { modelosProntos } from './modelos-prontos';

const grupos = [...new Set(modelosProntos.map((m) => m.grupo))];

export const Modelos = memo(function Modelos() {
  const [grupo, escolher] = useState(grupos[0]!);
  const lista = modelosProntos.filter((m) => m.grupo === grupo);
  return (
    <section aria-labelledby="novo-documento">
      <h2 id="novo-documento" className="rd-titulo-secao">
        Novo documento
      </h2>
      <div className="rd-grupos-modelos" role="group" aria-label="Grupos de modelos">
        {grupos.map((g) => (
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
              <MiniaturaDoDocumento
                projeto={m.projeto}
                indice={0}
                resultados={m.resultados}
                pasta={null}
                largura={m.projeto.pagina.orientacao === 'paisagem' ? 134 : 96}
              />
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
