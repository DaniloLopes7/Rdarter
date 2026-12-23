import { usarConfiguracoes } from './configuracoes';
import { usarDocumento } from './documento';

export const RECENTES_NA_BARRA = 4;

/** O processo principal grava a lista a cada abertura. Aqui ela acompanha na hora, sem ler o disco de novo. */
export function acompanharRecentes(): () => void {
  const lembrar = (pasta: string, velha?: string | null) => usarConfiguracoes.setState(c => ({ recentes: [pasta, ...c.recentes.filter(p => p !== pasta && p !== velha)].slice(0, 30) }));
  const { pasta } = usarDocumento.getState();
  if (pasta) lembrar(pasta);
  return usarDocumento.subscribe((s, antes) => {
    // Na mesma sessão, a pasta só muda de nome: o endereço antigo não existe mais.
    if (s.pasta && (s.sessao !== antes.sessao || s.pasta !== antes.pasta)) lembrar(s.pasta, s.sessao === antes.sessao ? antes.pasta : null);
  });
}
