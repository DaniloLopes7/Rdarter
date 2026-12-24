import { acharBloco } from '../../nucleo/blocos';
import { pedir, ponte } from '../ponte';
import { carregarBiblioteca } from './biblioteca';
import { usarConfiguracoes } from './configuracoes';
import { desfazer, receberDeFora, usarDocumento } from './documento';
import { avisarSozinho, usarInterface } from './interface';
import { carregarProjetos } from './projetos';

const ESPERA = 2000, VEZES_DAS_LISTAS = 4;

/** Com algo por gravar, quem decide entre as duas versões é a pessoa, na pergunta que aparece ao gravar. */
const parado = () => { const { gravacao, arrastando } = usarDocumento.getState(); return gravacao === 'salvo' && !arrastando; };

/** Traz para a janela o que um agente gravou no projeto aberto. */
export async function conferirProjeto(): Promise<boolean> {
  const { pasta, marca, projeto } = usarDocumento.getState();
  if (!pasta || !projeto || !parado()) return false;
  const vale = () => { const s = usarDocumento.getState(); return parado() && s.pasta === pasta && s.marca === marca && s.projeto === projeto; };
  const m = await pedir(ponte().projeto.marca(pasta));
  if (!m.ok || m.valor === marca || !vale()) return false;
  const r = await pedir(ponte().projeto.abrir(pasta));
  if (!r.ok || r.valor.situacao !== 'aberto' || !vale()) return false;
  const { aberto } = r.valor, { editando } = usarInterface.getState();
  // O editor de texto guarda o próprio conteúdo: aberto em um bloco que mudou, ele gravaria o antigo por cima.
  if (editando && JSON.stringify(acharBloco(projeto, editando)?.bloco) !== JSON.stringify(acharBloco(aberto.projeto, editando)?.bloco)) usarInterface.setState({ editando: null });
  receberDeFora(aberto);
  const novo = usarDocumento.getState().projeto;
  avisarSozinho('Um agente mudou o documento', 'Desfazer', desfazer, { vale: () => usarDocumento.getState().projeto === novo });
  return true;
}

/** Só com os agentes ligados: sem eles, ninguém mais mexe nos arquivos, e a janela parada não gasta nada. */
export function acompanharAgentes(): () => void {
  let ocupado = false, volta = 0, relogio: ReturnType<typeof setInterval> | undefined;
  async function conferir(listas: boolean) {
    if (ocupado || document.visibilityState === 'hidden') return;
    ocupado = true;
    try {
      const mudou = await conferirProjeto();
      if (!mudou && !listas) return;
      await carregarBiblioteca({ quieto: true });
      if (usarInterface.getState().tela === 'projetos') await carregarProjetos();
    } finally { ocupado = false; }
  }
  const aoVoltar = () => void conferir(true);
  function acertar(ligados = false) {
    if (ligados === (relogio !== undefined)) return;
    if (ligados) {
      relogio = setInterval(() => void conferir(++volta % VEZES_DAS_LISTAS === 0), ESPERA);
      window.addEventListener('focus', aoVoltar);
    } else {
      clearInterval(relogio); relogio = undefined;
      window.removeEventListener('focus', aoVoltar);
    }
  }
  acertar(usarConfiguracoes.getState().agentes);
  const soltar = usarConfiguracoes.subscribe(c => acertar(c.agentes));
  return () => { soltar(); acertar(false); };
}
