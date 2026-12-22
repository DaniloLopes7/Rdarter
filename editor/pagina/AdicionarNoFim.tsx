import { memo } from 'react';
import { Icone } from '../comum/Icone';
import { inserir, criadorDe } from '../estado/acoes';

const ITENS = [['texto', 'Texto'], ['codigo', 'Código R'], ['tabela', 'Tabela']] as const;

/** Faixa tracejada da última página: insere sempre no fim, qualquer que seja a seleção. */
export const AdicionarNoFim = memo(function AdicionarNoFim({ secao, indice }: { secao: string; indice: number }) {
  return (
    <div className="rd-adicionar">
      <span>Adicionar</span>
      {ITENS.map(([tipo, nome]) => <button key={tipo} type="button" onClick={() => inserir(criadorDe(tipo), { secao, indice })}><Icone nome={tipo} tamanho={17} />{nome}</button>)}
    </div>
  );
});
