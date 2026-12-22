import { Botao } from '../comum/Botao';
import { Detalhes } from '../comum/Detalhes';
import { Faixa } from '../comum/Faixa';
import { escolherR, pendenciaDe, usarAmbiente, verificarAmbiente } from '../estado/ambiente';
import { avisar } from '../estado/interface';
import { irPara } from '../estado/navegacao';
import { Secao } from './Secao';

const PROBLEMAS = { r: 'O R não foi encontrado', pacotes: 'Faltam pacotes do R', sessao: 'O R não respondeu ao teste', pandoc: 'Falta o Pandoc, que monta o PDF' };

async function verificar() {
  const ambiente = await verificarAmbiente();
  if (!ambiente) return avisar('Não foi possível verificar o R', 'Fechar');
  const falta = pendenciaDe(ambiente);
  if (falta) avisar(PROBLEMAS[falta], 'Resolver', () => irPara('primeiro-uso'));
  else avisar('Tudo instalado e funcionando', 'Fechar');
}
async function trocarR() {
  const ambiente = await escolherR();
  if (ambiente?.r) avisar(`Usando o R ${ambiente.r.versao}`, 'Fechar');
}

export function AmbienteR() {
  const { ambiente, verificando, falha } = usarAmbiente(), r = ambiente?.r;
  return (
    <Secao titulo="Ambiente R" texto="O R instalado no computador e os pacotes que o RDarter usa.">
      <div className="rd-ajustes__r">
        <span aria-hidden="true">R</span>
        <div><strong>{r ? `R ${r.versao}` : ambiente ? 'R não encontrado' : 'Procurando o R…'}</strong><code>{r ? r.caminho : ambiente ? 'Instale ou mostre onde ele está' : ' '}</code></div>
        <Botao indisponivel={verificando} onClick={() => void verificar()}>{verificando ? 'Verificando…' : 'Verificar de novo'}</Botao>
      </div>
      {ambiente?.pacotes.map(p => (
        <div key={p.nome} className="rd-ajustes__pacote">
          <div><code>{p.nome}</code><small>{p.funcao}</small></div>
          <span className={verificando ? undefined : p.versao ? 'rd-ajustes__certo' : 'rd-ajustes__ruim'}>{verificando ? 'Verificando…' : p.versao ?? 'Falta instalar'}</span>
        </div>
      ))}
      {falha && <div className="rd-ajustes__falha"><Faixa tom="erro">{falha.mensagem}</Faixa><Detalhes partes={[falha.comando, falha.detalhes]} /></div>}
      <div className="rd-ajustes__ligacoes">
        <button type="button" onClick={() => irPara('primeiro-uso')}>Refazer a configuração inicial</button>
        <button type="button" onClick={() => void trocarR()}>Escolher outro R</button>
      </div>
    </Secao>
  );
}
