import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { escreverTabela, lerTabela } from '../../nucleo/dados-do-campo';
import { colarCelulas, escreverCelula, excluirColuna, excluirLinha, inserirColuna, inserirLinha, lerColagem, totalDeColunas } from '../blocos/tabela';
import { BotaoDeIcone } from '../comum/BotaoDeIcone';

interface Props { nome: string; valor: string; id?: string; aoMudar: (valor: string) => void }

/** Células de um campo de tabela. Enter desce, criando a linha que faltar, e colar do Excel preenche a partir da célula. */
export function GradeDaTabela({ nome, valor, id, aoMudar }: Props) {
  const grade = useRef<HTMLDivElement>(null), linhas = lerTabela(valor), colunas = totalDeColunas(linhas), foco = useRef<[number, number]>([0, 0]);
  const por = (b: { linhas: string[][] }, em?: [number, number]) => {
    aoMudar(escreverTabela(b.linhas));
    if (em) requestAnimationFrame(() => grade.current?.querySelector<HTMLInputElement>(`[data-celula="${em}"]`)?.focus());
  };
  const b = { linhas };
  const colar = (e: ClipboardEvent, i: number, j: number) => {
    const novas = lerColagem(e.clipboardData.getData('text/plain'));
    if (!novas) return;
    e.preventDefault();
    por(colarCelulas(b, i, j, novas));
  };
  const tecla = (e: KeyboardEvent<HTMLInputElement>, i: number, j: number) => {
    const passo = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!passo || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (i + passo < 0) return;
    if (i + passo < linhas.length) grade.current?.querySelector<HTMLInputElement>(`[data-celula="${[i + passo, j]}"]`)?.focus();
    else if (e.key === 'Enter') por(inserirLinha(b, i + 1), [i + 1, j]);
  };
  const [y, x] = foco.current;
  return (
    <div className="rd-grade" role="group" aria-label={nome} data-desfazer-do-app="">
      <div ref={grade} className="rd-grade__celulas" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(76px, 1fr))` }}>
        {linhas.flatMap((l, i) => Array.from({ length: colunas }, (_, j) => (
          <input key={`${i},${j}`} id={i || j ? undefined : id} data-celula={`${i},${j}`} aria-label={`Linha ${i + 1}, coluna ${j + 1}`} value={l[j] ?? ''}
            onFocus={() => { foco.current = [i, j]; }} onPaste={e => colar(e, i, j)} onKeyDown={e => tecla(e, i, j)} onChange={e => por(escreverCelula(b, i, j, e.target.value))} />
        )))}
      </div>
      <div className="rd-grade__acoes">
        <span>Linha</span>
        <BotaoDeIcone icone="mais" nome="Adicionar linha" tamanhoDoIcone={16} onClick={() => por(inserirLinha(b, linhas.length), [linhas.length, 0])} />
        <BotaoDeIcone icone="menos" nome="Excluir a linha do cursor" tamanhoDoIcone={16} disabled={linhas.length < 2} onClick={() => por(excluirLinha(b, Math.min(foco.current[0], linhas.length - 1)), [Math.max(0, Math.min(y, linhas.length - 2)), x])} />
        <span>Coluna</span>
        <BotaoDeIcone icone="mais" nome="Adicionar coluna" tamanhoDoIcone={16} onClick={() => por(inserirColuna(b, colunas), [0, colunas])} />
        <BotaoDeIcone icone="menos" nome="Excluir a coluna do cursor" tamanhoDoIcone={16} disabled={colunas < 2} onClick={() => por(excluirColuna(b, Math.min(foco.current[1], colunas - 1)), [y, Math.max(0, Math.min(x, colunas - 2))])} />
      </div>
    </div>
  );
}
