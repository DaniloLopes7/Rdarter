import { enderecoDeArquivo } from '../../nucleo/contrato';
import { juntarFonte } from '../../nucleo/fontes';
import type { FonteDoProjeto } from '../../nucleo/tipos';
import { pedir, ponte } from '../ponte';
import { mudarDocumento, usarDocumento } from './documento';
import { avisar } from './interface';

const naJanela = new Map<string, FontFace>();
/** Deixa na janela só as fontes importadas do projeto aberto. */
export function registrarFontes(pasta: string | null, fontes: readonly FonteDoProjeto[] = []) {
  if (typeof FontFace !== 'function' || !document.fonts) return;
  const querem = new Map(pasta ? fontes.map(f => [enderecoDeArquivo(pasta, f.arquivo) + f.nome, f] as const) : []);
  for (const [chave, face] of naJanela) if (!querem.has(chave)) { document.fonts.delete(face); naJanela.delete(chave); }
  for (const [chave, f] of querem) {
    if (naJanela.has(chave)) continue;
    const face = new FontFace(f.nome, `url("${enderecoDeArquivo(pasta!, f.arquivo)}")`, { weight: f.pesoMaximo ? `${f.peso} ${f.pesoMaximo}` : String(f.peso), style: f.italico ? 'italic' : 'normal' });
    naJanela.set(chave, face);
    document.fonts.add(face);
    face.load().catch(() => {
      if (naJanela.get(chave) === face) avisar(`Não consegui ler a fonte ${f.nome}. Importe de novo.`, 'Fechar');
    });
  }
}
export function vigiarFontes() {
  const ver = () => { const { pasta, projeto } = usarDocumento.getState(); registrarFontes(pasta, projeto?.fontes); };
  ver();
  return usarDocumento.subscribe((s, antes) => { if (s.pasta !== antes.pasta || s.projeto?.fontes !== antes.projeto?.fontes) ver(); });
}
/** Abre a escolha do sistema e guarda o arquivo no projeto. Devolve o nome da fonte, ou `null`. */
export async function importarFonte(): Promise<string | null> {
  const { pasta, sessao } = usarDocumento.getState();
  if (!pasta) return null;
  const r = await pedir(ponte().projeto.importarFonte(pasta));
  if (!r.ok) { if (r.codigo !== 'cancelado') avisar(r.mensagem, 'Fechar'); return null; }
  const fonte = r.valor;
  if (!fonte || usarDocumento.getState().sessao !== sessao) return null;
  mudarDocumento(p => juntarFonte(p, fonte));
  return fonte.nome;
}
