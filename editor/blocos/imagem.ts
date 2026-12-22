import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco, BlocoImagem } from '../../nucleo/tipos';
import { lerArquivos } from '../estado/biblioteca';
import { mudarDocumento, usarDocumento } from '../estado/documento';
import { avisar } from '../estado/interface';
import { pedir, ponte } from '../ponte';

export const mudarImagem = (id: string, mudanca: Partial<BlocoImagem>, etiqueta?: string) => mudarDocumento(p => trocarBloco(p, id, b => ({ ...b, ...mudanca } as Bloco)), etiqueta);

/** Copia o arquivo para a pasta do projeto e guarda o caminho relativo no bloco. */
export async function trocarImagem(id: string, arquivo: File) {
  const { pasta, sessao } = usarDocumento.getState();
  if (!pasta) return;
  if (!arquivo.type.startsWith('image/')) return avisar(`“${arquivo.name}” não é uma imagem`, 'Fechar');
  const [solto] = await lerArquivos([arquivo]);
  const r = await pedir(ponte().projeto.importarImagem(pasta, solto));
  if (usarDocumento.getState().sessao !== sessao) return;
  if (!r.ok) return avisar(r.mensagem, 'Fechar');
  if (r.valor) mudarImagem(id, { arquivo: r.valor.arquivo });
}
