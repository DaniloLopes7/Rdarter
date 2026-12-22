import type { CSSProperties } from 'react';
import { estiloCss, temRespiro } from '../../nucleo/json-para-qmd';
import type { Bloco } from '../../nucleo/tipos';

/** O mesmo CSS que o núcleo escreve no PDF, no formato do React: a tela e o papel saem de uma regra só. */
export function estiloDaCaixa(b: Bloco): CSSProperties {
  const estilo: Record<string, string> = {};
  for (const parte of estiloCss(b.estilo).split('; ')) {
    const corte = parte.indexOf(': ');
    if (corte < 0) continue;
    const nome = parte.slice(0, corte);
    estilo[nome.startsWith('--') ? nome : nome.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())] = parte.slice(corte + 2);
  }
  if (temRespiro(b)) estilo['paddingTop'] = '14px';
  return estilo;
}
