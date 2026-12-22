import type { MouseEvent } from 'react';
import type { NomeDeTema } from '../../nucleo/tipos';
import { Icone } from './Icone';
import { LadrilhoDeTema } from './LadrilhoDeTema';

interface Props {
  /** `null` quando a cor veio do seletor. */
  atual: NomeDeTema | null;
  /** Cor ou gradiente em CSS, quando a pessoa escolheu uma própria. */
  corPropria?: string | null;
  /** Página livre: o Branco vira "Sem fundo". */
  semFundo?: boolean;
  aoEscolher: (tema: NomeDeTema) => void;
  aoAbrirSeletor: (e: MouseEvent<HTMLButtonElement>) => void;
}

const TEMAS = [['branco', 'Branco'], ['azul', 'Azul'], ['verde', 'Verde'], ['amarelo', 'Amarelo']] as const;

export function TemaDeCor({ atual, corPropria, semFundo, aoEscolher, aoAbrirSeletor }: Props) {
  return (
    <div className="rd-temas">
      {TEMAS.map(([tema, nome]) => (
        <LadrilhoDeTema key={tema} nome={semFundo && tema === 'branco' ? 'Sem fundo' : nome} cor={tema === 'branco' ? undefined : tema} ligado={!corPropria && atual === tema} aoClicar={() => aoEscolher(tema)}>Aa</LadrilhoDeTema>
      ))}
      <LadrilhoDeTema nome="Escolher cor ou gradiente" cor="seletor" ligado={!!corPropria} style={corPropria && corPropria !== 'transparent' ? { background: corPropria } : undefined} aoClicar={aoAbrirSeletor}>
        <span><Icone nome="conta-gotas" tamanho={18} /></span>
      </LadrilhoDeTema>
    </div>
  );
}
