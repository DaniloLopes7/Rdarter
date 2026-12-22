import { memo } from 'react';
import { colorirR } from '../../nucleo/sintaxe';
import { classes } from './classes';

/** Código parado, sem CodeMirror. Mostre este até a pessoa entrar no bloco: com muitos blocos, é o que mantém a página leve. */
export const CodigoR = memo(function CodigoR({ codigo, linhasComErro, tamanho = 14 }: { codigo: string; linhasComErro?: readonly number[]; tamanho?: number }) {
  return (
    <div className="rd-codigo" style={tamanho === 14 ? undefined : { fontSize: tamanho, lineHeight: `${tamanho + 8}px` }}>
      {codigo.split('\n').map((linha, i) => (
        <div key={i} className={classes('rd-codigo__linha', linhasComErro?.includes(i + 1) && 'rd-codigo__linha--erro')} style={tamanho === 14 ? undefined : { minHeight: tamanho + 8 }}>
          <span aria-hidden="true">{i + 1}</span>
          <span>{colorirR(linha).map((p, j) => p.tipo ? <span key={j} className={p.tipo}>{p.texto}</span> : p.texto)}</span>
        </div>
      ))}
    </div>
  );
});
