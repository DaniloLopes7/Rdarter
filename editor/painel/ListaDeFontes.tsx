import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { FONTES_DO_APP, familiaCss, nomesImportados, type GeneroDaFonte } from '../../nucleo/fontes';
import { Botao } from '../comum/Botao';
import { Icone } from '../comum/Icone';
import { usarDocumento } from '../estado/documento';
import { importarFonte } from '../estado/fontes';
import './painel.css';

const GENEROS: Record<GeneroDaFonte, string> = { serifa: 'Com serifa', 'sem-serifa': 'Sem serifa', codigo: 'Para código', destaque: 'Para títulos' };
const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface Props { valor: string; /** Primeira opção, que devolve um nome vazio: a letra de quem está em volta. */ padrao?: string; aoEscolher: (nome: string) => void; aoFechar: () => void }

/** Cada fonte aparece com a própria letra. Setas e Enter escolhem sem sair da busca. */
export function ListaDeFontes({ valor, padrao, aoEscolher, aoFechar }: Props) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), [busca, setBusca] = useState(''), fontes = usarDocumento(s => s.projeto?.fontes), importadas = nomesImportados({ fontes });
  const rotulo = (n: string) => n || padrao!;
  const grupos = [
    { titulo: '', nomes: padrao ? [''] : [] },
    { titulo: 'Importadas', nomes: importadas },
    ...(Object.keys(GENEROS) as GeneroDaFonte[]).map(g => ({ titulo: GENEROS[g], nomes: FONTES_DO_APP.filter(f => f.genero === g && !importadas.includes(f.nome)).map(f => f.nome) })),
  ].map(g => ({ ...g, nomes: g.nomes.filter(n => semAcento(rotulo(n)).includes(semAcento(busca.trim()))) })).filter(g => g.nomes.length);
  const nomes = grupos.flatMap(g => g.nomes), [ativa, setAtiva] = useState(valor), atual = nomes.includes(ativa) ? ativa : nomes[0];
  useEffect(() => { caixa.current?.scrollIntoView({ block: 'nearest' }); }, []);
  useEffect(() => { caixa.current?.querySelector('[data-ativa]')?.scrollIntoView({ block: 'nearest' }); }, [atual]);
  useEffect(() => {
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) aoFechar(); };
    document.addEventListener('pointerdown', fora, true);
    return () => document.removeEventListener('pointerdown', fora, true);
  }, [aoFechar]);
  const tecla = (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); aoFechar(); }
    else if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); if (atual !== undefined) aoEscolher(atual); }
    else if (passo && nomes.length) { e.preventDefault(); setAtiva(nomes[(nomes.indexOf(atual!) + passo + nomes.length) % nomes.length]!); }
  };
  return (
    <div ref={caixa} className="rd-fontes" role="dialog" aria-label="Escolher fonte" onKeyDown={tecla}>
      <label className="rd-busca"><Icone nome="buscar" tamanho={18} /><input autoFocus className="rd-entrada" role="combobox" aria-expanded="true" aria-controls={id} aria-activedescendant={atual === undefined ? undefined : `${id}-${nomes.indexOf(atual)}`} aria-label="Buscar fonte" placeholder="Buscar fonte" value={busca} onChange={e => setBusca(e.target.value)} /></label>
      <div id={id} className="rd-fontes__lista" role="listbox" aria-label="Fontes">
        {grupos.map(g => (
          <div key={g.titulo} role="group" aria-label={g.titulo || padrao}>
            {g.titulo && <span aria-hidden="true">{g.titulo}</span>}
            {g.nomes.map(n => (
              <div key={n} id={`${id}-${nomes.indexOf(n)}`} role="option" aria-selected={n === valor} data-ativa={n === atual ? '' : undefined} style={n ? { fontFamily: familiaCss(n) } : { fontSize: 14 }} onPointerMove={() => setAtiva(n)} onClick={() => aoEscolher(n)}>
                {rotulo(n)}{n === valor && <Icone nome="certo" tamanho={16} />}
              </div>
            ))}
          </div>
        ))}
        {!nomes.length && <p>Nenhuma fonte com esse nome. Você pode importar o arquivo dela.</p>}
      </div>
      <Botao icone="importar" onClick={() => void importarFonte().then(n => { if (n) aoEscolher(n); })}>Importar fonte…</Botao>
    </div>
  );
}
