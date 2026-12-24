import { useEffect, useState } from 'react';
import { AGENTES, ligacaoDoAgente, type Agente, type Conexao } from '../../nucleo/agentes';
import { Botao } from '../comum/Botao';
import { copiar } from '../comum/copiar';
import { mudarConfiguracoes, usarConfiguracoes } from '../estado/configuracoes';
import { ponte } from '../ponte';
import { LinhaDeChave } from './LinhaDeChave';
import { LinhaDeEscolha } from './LinhaDeEscolha';
import { Secao } from './Secao';

export function AgentesDeIA() {
  const ligados = usarConfiguracoes(c => c.agentes === true), [conexao, setConexao] = useState<Conexao | null>(null), [agente, setAgente] = useState<Agente>('claude-code');
  useEffect(() => {
    if (!ligados) return;
    let vale = true;
    void ponte().configuracoes.conexao().then(c => { if (vale) setConexao(c); }, () => {});
    return () => { vale = false; };
  }, [ligados]);
  const ligacao = conexao && ligacaoDoAgente(agente, conexao);
  return (
    <Secao titulo="Agentes de IA" texto="Programas como Claude Code, Codex e Cursor montam documentos no RDarter junto com você.">
      <LinhaDeChave nome="Permitir agentes de IA" ligada={ligados} aoMudar={agentes => void mudarConfiguracoes(c => ({ ...c, agentes }))}
        texto="Um agente lê, cria e edita projetos e elementos, exporta arquivos e roda código R com as suas permissões neste computador. Ele só trabalha nas pastas confiáveis e não exclui projetos." />
      {ligados && <>
        <LinhaDeEscolha nome="Programa" valor={agente} opcoes={AGENTES} aoMudar={setAgente} />
        {ligacao && (
          <div className="rd-ajustes__ligacao">
            <p>{ligacao.onde}</p>
            <pre tabIndex={0} aria-label="Texto para copiar">{ligacao.texto}</pre>
            <Botao icone="duplicar" onClick={() => void copiar(ligacao.texto, 'Copiado', 'Não foi possível copiar. Selecione o texto')}>Copiar</Botao>
          </div>
        )}
      </>}
    </Secao>
  );
}
