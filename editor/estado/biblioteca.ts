import { create } from 'zustand';
import type { ArquivoSolto } from '../../nucleo/contrato';
import type { Elemento } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { avisar, avisarSozinho, usarInterface } from './interface';

export const usarBiblioteca = create<{ elementos: readonly Elemento[]; carregada: boolean }>()(() => ({ elementos: [], carregada: false }));
const { getState: ler, setState: por } = usarBiblioteca;

export const acharElemento = (nome: string) => ler().elementos.find(e => e.nome === nome);

/** Fora da lista, mas ainda no disco até o prazo do Desfazer passar. */
const saindo = new Set<string>();

/** `quieto`: ninguém pediu a leitura. Uma falha não vira aviso, e uma lista igual não redesenha a tela. */
export async function carregarBiblioteca({ quieto = false } = {}) {
  const antes = ler().elementos, r = await pedir(ponte().elemento.listar());
  if (!r.ok) { if (!quieto) avisar(r.mensagem, 'Fechar'); return; }
  const elementos = r.valor.filter(e => !saindo.has(e.nome));
  // A pessoa salvou ou excluiu durante a leitura: esta lista já está velha.
  if (quieto && (ler().elementos !== antes || JSON.stringify(elementos) === JSON.stringify(antes))) return;
  por({ elementos, carregada: true });
}
function trocar(lista: readonly Elemento[], e: Elemento): readonly Elemento[] {
  saindo.delete(e.nome);
  return lista.some(x => x.nome === e.nome) ? lista.map(x => x.nome === e.nome ? e : x) : [...lista, e];
}

export const trocarNaBiblioteca = (e: Elemento) => por(s => ({ elementos: trocar(s.elementos, e) }));

/** Grava e põe na lista. Devolve o elemento como ficou no disco, ou `null` se falhou. */
export async function salvarElemento(e: Elemento): Promise<Elemento | null> {
  const r = await pedir(ponte().elemento.salvar(e));
  if (!r.ok) { avisar(r.mensagem, 'Fechar'); return null; }
  trocarNaBiblioteca(r.valor);
  return r.valor;
}

/** Tira da lista na hora e do disco só quando o prazo do Desfazer passa. `emUso` completa o aviso. */
export function excluirElemento(nome: string, emUso: boolean) {
  const lugar = ler().elementos.findIndex(e => e.nome === nome), e = ler().elementos[lugar];
  if (!e) return;
  saindo.add(nome);
  por(s => ({ elementos: s.elementos.filter(x => x !== e) }));
  const devolver = () => { saindo.delete(nome); por(s => s.elementos.some(x => x.nome === nome) ? s : { elementos: [...s.elementos.slice(0, lugar), e, ...s.elementos.slice(lugar)] }); };
  avisar(`“${e.rotulo}” excluído${emUso ? '. O documento manteve as cópias' : ''}`, 'Desfazer', devolver, async () => {
    // Um elemento novo com o mesmo nome pode ter tomado o lugar durante o prazo.
    if (acharElemento(nome)) { saindo.delete(nome); return; }
    const r = await pedir(ponte().elemento.excluir(nome));
    saindo.delete(nome);
    if (!r.ok) { devolver(); avisarSozinho(r.mensagem, 'Fechar'); }
  });
}

/** Sem arquivos, abre a escolha do sistema. `verElementos` é a ação do aviso fora da biblioteca. */
export async function importarElementos(verElementos: () => void, arquivos?: ArquivoSolto[]) {
  const r = await pedir(ponte().elemento.importar(arquivos));
  if (!r.ok) { if (r.codigo !== 'cancelado') avisar(r.mensagem, 'Fechar'); return; }
  const { importados, falhas } = r.valor;
  if (!importados.length && !falhas.length) return;
  por(s => ({ elementos: importados.reduce<readonly Elemento[]>(trocar, s.elementos) }));
  const feito = importados.length === 1 ? `“${importados[0]!.rotulo}” importado` : importados.length ? `${importados.length} elementos importados` : 'Nada foi importado';
  const ruins = falhas.map(f => f.motivo ? `${f.arquivo} (${f.motivo})` : f.arquivo).join(', ');
  const ver = importados.length > 0 && usarInterface.getState().tela !== 'elementos';
  avisar(feito + (ruins ? `. Não deu para ler: ${ruins}` : ''), ver ? 'Ver elementos' : 'Fechar', ver ? verElementos : undefined);
}
/** Lê os arquivos soltos na janela ou escolhidos em um `<input type="file">`. */
export const lerArquivos = (lista: Iterable<File>): Promise<ArquivoSolto[]> => Promise.all([...lista].map(async f => ({ nome: f.name, dados: new Uint8Array(await f.arrayBuffer()) })));
