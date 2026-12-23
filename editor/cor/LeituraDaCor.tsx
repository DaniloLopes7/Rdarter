import { contraste, leitura } from '../../nucleo/cor';
import { Chave } from '../comum/Chave';

const TEXTOS = { boa: 'Boa leitura', grande: 'Só para letras grandes', dificil: 'Difícil de ler' } as const;

/** Sem `aoMudarAjuste`, só informa: é o caso da cor do texto, que a pessoa está escolhendo agora. */
export function LeituraDaCor({ texto, fundo, ajustar, aoMudarAjuste }: { texto: string; fundo: string; ajustar: boolean; aoMudarAjuste?: (ligado: boolean) => void }) {
  const razao = contraste(texto, fundo), nivel = leitura(razao);
  // Arredonda para baixo: 4,46 não pode aparecer como 4,5 ao lado de "Só para letras grandes".
  const numero = (Math.floor(razao * 10) / 10).toFixed(1).replace('.', ',');
  return (
    <div className="rd-cor__leitura">
      <span aria-hidden="true" style={{ background: fundo || 'var(--doc-branco)', color: texto || 'var(--doc-tinta)' }}>Aa</span>
      <span role="status" className={`rd-cor__contraste rd-cor__contraste--${nivel}`}><strong>Contraste {numero}:1</strong><span>{TEXTOS[nivel]}</span></span>
      {aoMudarAjuste && <><span className="rd-cor__ajustar">Ajustar texto</span><Chave tamanho="pequena" ligada={ajustar} aoMudar={aoMudarAjuste} rotulo="Ajustar a cor do texto para manter a leitura" title="Troca a cor do texto quando o fundo dificulta a leitura" /></>}
    </div>
  );
}
