import type { BlocoCodigo, BlocoItem, ResultadoDeBloco } from '../../nucleo/tipos';
import { trocarBloco } from '../../nucleo/secoes';
import type { Bloco } from '../../nucleo/tipos';
import { mudarDocumento } from '../estado/documento';
import { usarConfiguracoes } from '../estado/configuracoes';
import { avisar } from '../estado/interface';
import { ProblemaDoR } from './ProblemaDoR';
import { comLinha, limiteSeguinte, pacoteQueFalta, rotuloDoLimite } from './mensagens-do-r';

async function copiar(comando: string) {
  try {
    await navigator.clipboard.writeText(comando);
    avisar('Comando copiado', 'Fechar');
  } catch { avisar('Não foi possível copiar. Selecione o comando no bloco', 'Fechar'); }
}

export function ProblemasDoR({ bloco, resultado: r }: { bloco: BlocoCodigo | BlocoItem; resultado: ResultadoDeBloco }) {
  const item = bloco.tipo === 'item', padrao = usarConfiguracoes(c => c.execucao.tempoLimitePadrao);
  const limite = item ? padrao : bloco.tempoLimite ?? 10, seguinte = item ? null : limiteSeguinte(limite);
  return <>
    {r.status === 'tempo' && (
      <ProblemaDoR tom="erro" acao={seguinte ? { texto: `Aumentar para ${rotuloDoLimite(seguinte)}`, aoClicar: () => mudarDocumento(p => trocarBloco(p, bloco.id, b => ({ ...b, tempoLimite: seguinte } as Bloco))) } : undefined}
        ajuda={seguinte ? undefined : item ? 'Use menos dados ou simplifique a função. O limite está em Configurações.' : 'Este é o maior limite. Divida o código em blocos menores ou use menos dados.'}>
        O {item ? 'item' : 'bloco'} passou de {rotuloDoLimite(limite)}
      </ProblemaDoR>
    )}
    {r.erros.map((e, i) => {
      const pacote = pacoteQueFalta(e.mensagem), comando = `install.packages("${pacote}")`;
      return (
        <ProblemaDoR key={`e${i}`} tom="erro" acao={pacote ? { texto: 'Copiar comando', aoClicar: () => void copiar(comando) } : undefined}
          ajuda={pacote && <>O pacote {pacote} não está instalado neste computador. Abra o R, rode <code>{comando}</code> e clique em Testar.</>}>
          {comLinha(e)}
        </ProblemaDoR>
      );
    })}
    {r.avisos.map((a, i) => <ProblemaDoR key={`a${i}`} tom="aviso">{comLinha(a)}</ProblemaDoR>)}
  </>;
}
