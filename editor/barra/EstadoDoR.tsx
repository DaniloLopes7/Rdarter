import { classes } from '../comum/classes';
import { irPara } from '../estado/navegacao';
import { usarResultados } from '../estado/resultados';

export function EstadoDoR() {
  const testando = usarResultados(s => s.testando), { estado, versao } = usarResultados(s => s.situacao);
  const ocupado = testando || estado === 'ocupado';
  const texto = estado === 'ausente' ? 'R não encontrado' : estado === 'reiniciando' ? 'Reiniciando o R…' : ocupado ? 'Executando blocos…' : `R ${versao ? `${versao} ` : ''}pronto`;
  return <button type="button" title="Abrir configurações" className={classes('rd-sessao', (ocupado || estado !== 'pronto') && 'rd-sessao--andamento')} onClick={() => irPara('configuracoes')}><span role="status">{texto}</span></button>;
}
