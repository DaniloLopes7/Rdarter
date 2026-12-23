import type { BlocoElemento, BlocoItem } from '../../nucleo/tipos';
import { Botao } from '../comum/Botao';
import { usarBiblioteca } from '../estado/biblioteca';
import { atualizarCopias, modeloDiferente } from '../estado/copias';

/** Para o painel do bloco. Só aparece quando a cópia do projeto difere da biblioteca. */
export function AtualizarElemento({ bloco }: { bloco: BlocoElemento | BlocoItem }) {
  const diferente = usarBiblioteca(s => !!modeloDiferente(bloco, s.elementos));
  return diferente ? <Botao grande style={{ width: '100%', marginTop: 8 }} onClick={() => atualizarCopias([bloco.id])}>Atualizar com o da biblioteca</Botao> : null;
}
