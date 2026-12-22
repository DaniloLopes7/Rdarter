import { Faixa } from '../comum/Faixa';
import { usarDocumento } from '../estado/documento';
import { testarTudo } from '../estado/navegacao';

/** Projeto de origem desconhecida, aberto com "Abrir sem rodar" (seção 13.2). */
export function FaixaSemRodar() {
  const semRodar = usarDocumento(s => s.semRodar);
  if (!semRodar) return null;
  return <div className="rd-sem-rodar"><Faixa tom="aviso" botao="Confiar e rodar" aoClicar={testarTudo}>Projeto aberto sem rodar o código R. Os resultados aparecem depois que você liberar.</Faixa></div>;
}
