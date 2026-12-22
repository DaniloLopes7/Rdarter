import { create } from 'zustand';
import { medir, type Medidas } from '../../nucleo/livre';
import type { Projeto } from '../../nucleo/tipos';
import { usarDocumento } from './documento';

/** Altura natural de cada bloco livre, em milímetros, medida na tela. Não vai para o arquivo. */
export const usarMedidas = create<{ alturas: Readonly<Record<string, number>> }>()(() => ({ alturas: {} }));

/** Diferenças de até 0,12 mm são arredondamento do navegador: ignorá-las evita um laço de medir e redesenhar. */
export function registrarAlturas(novas: Record<string, number>) {
  const { alturas } = usarMedidas.getState();
  const mudaram = Object.entries(novas).filter(([id, h]) => h > 0 && Math.abs((alturas[id] ?? 0) - h) > 0.12);
  if (mudaram.length) usarMedidas.setState({ alturas: { ...alturas, ...Object.fromEntries(mudaram) } });
}

/** Caixas dos blocos livres com a altura real, no formato que o núcleo pede. */
export function medidasDosLivres(projeto: Projeto | null = usarDocumento.getState().projeto): Medidas {
  const { alturas } = usarMedidas.getState(), medidas: Medidas = {};
  for (const s of projeto?.secoes ?? []) for (const b of s.blocos) {
    if (!b.moldura) continue;
    const { x, y, largura, altura } = medir(b, {});
    medidas[b.id] = { x, y, largura, altura: b.moldura.alturaAutomatica ? alturas[b.id] ?? altura : altura };
  }
  return medidas;
}
