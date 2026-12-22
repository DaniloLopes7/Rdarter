import { ESTILO_PADRAO } from '../../nucleo/blocos';
import type { BlocoTabela, BlocoTexto, NomeDeFonte } from '../../nucleo/tipos';
import { formatar, usarEdicaoDeTexto, type FormatoDeEstilo } from '../blocos/editor-de-texto';
import { Deslizante } from '../comum/Deslizante';
import { Ferramenta } from '../comum/Ferramenta';
import { Ferramentas } from '../comum/Ferramentas';
import { TituloDeSecao } from '../comum/TituloDeSecao';
import { LetraDoBloco } from './LetraDoBloco';
import { manterFoco, mudarEstilo } from './mudar-bloco';

const FONTES: readonly { valor: NomeDeFonte; rotulo: string }[] = (['Times New Roman', 'Inter', 'JetBrains Mono'] as const).map(f => ({ valor: f, rotulo: f }));
const FAMILIAS: Record<NomeDeFonte, string> = { 'Times New Roman': 'var(--font-documento)', Inter: 'var(--font-interface)', 'JetBrains Mono': 'var(--font-codigo)' };
const SEGUINTE = { left: 'center', center: 'right', right: 'left' } as const;
const ALINHAMENTOS = { left: ['alinhar-esquerda', 'à esquerda'], center: ['alinhar-centro', 'ao centro'], right: ['alinhar-direita', 'à direita'] } as const;
const FORMATOS = [['negrito', 'Negrito'], ['italico', 'Itálico'], ['sublinhado', 'Sublinhar']] as const;

/** Letra, tamanho e formatos. Com um trecho marcado, os formatos valem só para ele. */
export function PropriedadesDoTexto({ bloco: b }: { bloco: BlocoTexto | BlocoTabela }) {
  const e = { ...ESTILO_PADRAO, ...b.estilo }, noTrecho = usarEdicaoDeTexto(s => s.id === b.id ? s.ligados : '').split(' ');
  const formato = (f: FormatoDeEstilo, nome: string, linha?: number) => <Ferramenta key={f} nome={nome} icone={f} linha={linha} ligada={!!e[f] || noTrecho.includes(f)} aoClicar={() => formatar(b.id, f)} />;
  const [icone, lado] = ALINHAMENTOS[e.alinhamento];
  return <>
    <TituloDeSecao>Editor de texto</TituloDeSecao>
    <div onMouseDown={manterFoco}>
      <Ferramentas>
        <LetraDoBloco letra="Aa" fonte={FAMILIAS[e.fonte]} rotulo="Fonte" valor={e.fonte} opcoes={FONTES} aoMudar={fonte => mudarEstilo(b.id, { fonte })} />
        {formato('riscado', 'Riscado')}
        <Ferramenta nome="Alinhar" icone={icone} rotulo={`Alinhar: ${lado}`} aoClicar={() => mudarEstilo(b.id, { alinhamento: SEGUINTE[e.alinhamento] })} />
        <Deslizante nome="Tamanho" icone="tamanho" minimo={11} maximo={48} valor={e.tamanho} esticado style={{ gridColumn: 4, gridRow: '2 / 4' }} aoMudar={tamanho => mudarEstilo(b.id, { tamanho }, 'tamanho')} />
        <Deslizante nome="Entrelinha" icone="entrelinha" minimo={1} maximo={2.4} passo={0.05} valor={e.entrelinha} texto={String(Number(e.entrelinha.toFixed(2))).replace('.', ',')} esticado style={{ gridColumn: 5, gridRow: '2 / 4' }} aoMudar={entrelinha => mudarEstilo(b.id, { entrelinha }, 'entrelinha')} />
        {FORMATOS.map(([f, nome]) => formato(f, nome, 3))}
      </Ferramentas>
    </div>
  </>;
}
